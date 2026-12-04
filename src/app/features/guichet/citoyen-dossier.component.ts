import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { DemandeResume, PageResponse, ServiceMunicipal } from '../../core/models/api.models';
import { AccueilService } from '../../core/services/accueil.service';
import { CatalogueService } from '../../core/services/catalogue.service';
import { CitoyenCourantService } from '../../core/services/citoyen-courant.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';
import { MaillonFil, PageHeroComponent } from '../../shared/page-hero.component';
import { StatutBadgeComponent } from '../../shared/statut-badge.component';

/** Dossier d'un citoyen au guichet : ses demandes, et ouverture d'une nouvelle démarche à sa place. */
@Component({
  selector: 'app-citoyen-dossier',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, ReactiveFormsModule, MatIconModule, FcfaPipe, PageHeroComponent, StatutBadgeComponent],
  template: `
    <app-page-hero titre="Dossier du citoyen" [fil]="fil()" />
    <div class="container page">
      <div class="identite card">
        <mat-icon class="grand">person</mat-icon>
        <div class="texte">
          @if (citoyen(); as c) {
            <h2>{{ c.prenom }} {{ c.nom }}</h2>
            <p class="muted">{{ c.telephone ?? 'Sans téléphone' }} · {{ c.sansEmail ? 'Sans email' : c.email }}</p>
          } @else {
            <h2>Citoyen n° {{ id }}</h2>
            <p class="muted">Les coordonnées ne sont plus en mémoire : retrouvez le citoyen par une recherche pour les afficher.</p>
          }
        </div>
        <a class="btn btn-outline btn-sm" routerLink="/accueil/citoyens">Changer de citoyen</a>
      </div>

      <div class="colonnes">
        <section class="card">
          <h2>Nouvelle démarche</h2>
          <p class="muted">Choisissez la démarche demandée par le citoyen : un brouillon est ouvert à son nom.</p>
          <form class="recherche" (submit)="chercherService($event)">
            <input class="input" [formControl]="rechercheService" placeholder="Rechercher une démarche" aria-label="Rechercher une démarche" />
            <button type="submit" class="btn btn-outline">Rechercher</button>
          </form>
          @if (erreurCreation()) { <p class="alert alert-error" role="alert">{{ erreurCreation() }}</p> }
          @if (chargementServices()) {
            <div class="spinner" role="status" aria-label="Chargement"></div>
          } @else {
            @for (s of services(); track s.id) {
              <div class="service">
                <span class="infos"><strong>{{ s.nom }}</strong><small class="muted">{{ s.tarif | fcfa }}@if (s.delaiLegal) { · {{ s.delaiLegal }} jour(s) }</small></span>
                <button type="button" class="btn btn-primary btn-sm" (click)="commencer(s)" [disabled]="creation()">Choisir</button>
              </div>
            } @empty {
              <p class="vide">Aucune démarche trouvée.</p>
            }
          }
        </section>

        <section class="card">
          <h2>Demandes du citoyen</h2>
          @if (chargementDemandes()) {
            <div class="spinner" role="status" aria-label="Chargement"></div>
          } @else if (erreurDemandes()) {
            <p class="alert alert-error">{{ erreurDemandes() }}</p>
          } @else if (demandes(); as r) {
            @for (d of r.contenu; track d.id) {
              <a class="demande" [routerLink]="['/accueil/demandes', d.id]" [queryParams]="{ citoyen: id }">
                <span class="infos"><strong>{{ d.serviceNom }}</strong><small class="muted">N° {{ d.id }} · {{ d.dateCreation | date: 'dd/MM/yyyy' }} · {{ d.montant | fcfa }}</small></span>
                <app-statut-badge [statut]="d.statut" />
              </a>
            } @empty {
              <p class="vide">Aucune demande pour ce citoyen.</p>
            }
            @if (r.totalPages > 1) {
              <nav class="pagination" aria-label="Pagination">
                <button type="button" class="btn btn-outline btn-sm" [disabled]="r.premiere" (click)="chargerDemandes(r.page - 1)">Précédent</button>
                <span>Page {{ r.page + 1 }} sur {{ r.totalPages }}</span>
                <button type="button" class="btn btn-outline btn-sm" [disabled]="r.derniere" (click)="chargerDemandes(r.page + 1)">Suivant</button>
              </nav>
            }
          }
        </section>
      </div>
    </div>
  `,
  styles: [`
    .page { padding-block: 28px 8px; }
    .identite { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
    .identite .texte { flex: 1; }
    .identite h2 { margin: 0; }
    .identite p { margin: 2px 0 0; }
    .grand { width: 48px; height: 48px; font-size: 44px; color: var(--c-green); }
    .colonnes { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; align-items: start; }
    @media (max-width: 900px) { .colonnes { grid-template-columns: 1fr; } .identite { flex-wrap: wrap; } }
    h2 { font-size: 1.25rem; }
    .recherche { display: flex; gap: 10px; margin-bottom: 12px; }
    .service, .demande { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-top: 1px solid var(--c-line); color: var(--c-ink); text-decoration: none; }
    .demande:hover { background: var(--c-surface); }
    .infos small { display: block; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding-top: 14px; }
  `],
})
export class CitoyenDossierComponent {
  private readonly accueil = inject(AccueilService);
  private readonly catalogue = inject(CatalogueService);
  private readonly courant = inject(CitoyenCourantService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly citoyen = computed(() => {
    const c = this.courant.courant();
    return c && c.id === this.id ? c : null;
  });
  protected readonly fil = computed<MaillonFil[]>(() => {
    const c = this.citoyen();
    return [{ label: 'Citoyens', lien: '/accueil/citoyens' }, { label: c ? `${c.prenom} ${c.nom}` : 'Citoyen n° ' + this.id }];
  });

  protected readonly rechercheService = new FormControl('', { nonNullable: true });
  protected readonly services = signal<ServiceMunicipal[]>([]);
  protected readonly chargementServices = signal(true);
  protected readonly creation = signal(false);
  protected readonly erreurCreation = signal<string | null>(null);

  protected readonly demandes = signal<PageResponse<DemandeResume> | null>(null);
  protected readonly chargementDemandes = signal(true);
  protected readonly erreurDemandes = signal<string | null>(null);

  constructor() {
    this.chargerServices();
    this.chargerDemandes(0);
  }

  protected chercherService(event: Event): void {
    event.preventDefault();
    this.chargerServices();
  }

  protected commencer(service: ServiceMunicipal): void {
    this.creation.set(true);
    this.erreurCreation.set(null);
    this.accueil.creerDemande(this.id, service.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => {
        this.toast.succes('Brouillon ouvert au nom du citoyen.');
        void this.router.navigate(['/accueil/demandes', d.id], { queryParams: { citoyen: this.id } });
      },
      error: (err: unknown) => {
        this.creation.set(false);
        this.erreurCreation.set(lireErreur(err).message);
      },
    });
  }

  protected chargerDemandes(page: number): void {
    this.chargementDemandes.set(true);
    this.erreurDemandes.set(null);
    this.accueil.demandesDuCitoyen(this.id, page, 10).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.demandes.set(r);
        this.chargementDemandes.set(false);
      },
      error: (err: unknown) => {
        this.erreurDemandes.set(lireErreur(err).message);
        this.chargementDemandes.set(false);
      },
    });
  }

  private chargerServices(): void {
    this.chargementServices.set(true);
    this.catalogue.services({ recherche: this.rechercheService.value, taille: 12 }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.services.set(r.contenu);
        this.chargementServices.set(false);
      },
      error: (err: unknown) => {
        this.erreurCreation.set(lireErreur(err).message);
        this.chargementServices.set(false);
      },
    });
  }
}
