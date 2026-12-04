import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { catchError, forkJoin, of } from 'rxjs';
import { ChampFormulaire, ServiceMunicipal } from '../../core/models/api.models';
import { CatalogueService } from '../../core/services/catalogue.service';
import { CitoyenService } from '../../core/services/citoyen.service';
import { DemandeService } from '../../core/services/demande.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';
import { MaillonFil, PageHeroComponent } from '../../shared/page-hero.component';

/** Point d'entrée d'une démarche : récapitulatif du service, puis création du brouillon (ou reprise d'un brouillon existant). */
@Component({
  selector: 'app-nouvelle-demande',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, FcfaPipe, PageHeroComponent],
  template: `
    <app-page-hero titre="Nouvelle démarche" [fil]="fil()" />
    <div class="container page">
      @if (chargement()) {
        <div class="spinner" role="status" aria-label="Chargement"></div>
      } @else if (erreur() && !service()) {
        <p class="alert alert-error">{{ erreur() }}</p>
        <a class="btn btn-outline" routerLink="/demarches">Retour aux démarches</a>
      } @else if (service(); as s) {
        <div class="card carte">
          <h2>{{ s.nom }}</h2>
          @if (s.description) { <p>{{ s.description }}</p> }
          <div class="infos">
            <p><mat-icon>payments</mat-icon> <strong>Frais :</strong> {{ s.tarif | fcfa }}</p>
            <p><mat-icon>schedule</mat-icon> <strong>Délai légal :</strong> {{ s.delaiLegal ? s.delaiLegal + ' jour(s)' : 'Non précisé' }}</p>
          </div>

          <h3>Avant de commencer</h3>
          <p class="muted">Préparez ces documents, au format PDF, JPEG ou PNG (5 Mo maximum chacun) :</p>
          <ul class="liste">
            @for (p of pieces(); track p.id) { <li><mat-icon>task_alt</mat-icon> {{ p.libelle }} @if (!p.obligatoire) { <em>(facultatif)</em> }</li> }
            @empty { <li class="muted">Aucune pièce justificative n'est demandée.</li> }
          </ul>

          @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }

          @if (brouillonId(); as b) {
            <p class="alert alert-info">Vous avez déjà un brouillon pour cette démarche (n° {{ b }}).</p>
            <div class="actions">
              <a class="btn btn-primary" [routerLink]="['/espace/demandes', b]">Reprendre mon brouillon</a>
              <button type="button" class="btn btn-outline" (click)="commencer()" [disabled]="creation()">Commencer une nouvelle demande</button>
            </div>
          } @else {
            <div class="actions">
              <button type="button" class="btn btn-primary" (click)="commencer()" [disabled]="creation()">
                @if (creation()) { Création… } @else { Commencer la démarche <mat-icon>arrow_forward</mat-icon> }
              </button>
              <a class="btn btn-outline" routerLink="/demarches">Retour</a>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .page { max-width: 820px; padding-block: 32px 8px; }
    .carte h3 { margin-top: 22px; font-size: 1.15rem; }
    .infos { display: flex; flex-wrap: wrap; gap: 8px 28px; margin: 12px 0; padding: 12px 16px; border: 1px solid var(--c-green); border-radius: 14px; background: var(--c-mint); }
    .infos p { display: flex; align-items: center; gap: 8px; margin: 0; }
    .liste { margin: 0 0 20px; padding: 0; list-style: none; }
    .liste li { display: flex; align-items: center; gap: 8px; padding: 5px 0; }
    .liste mat-icon { color: var(--c-green); }
    .liste em { color: var(--c-muted); font-style: normal; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; }
  `],
})
export class NouvelleDemandeComponent {
  private readonly catalogue = inject(CatalogueService);
  private readonly citoyen = inject(CitoyenService);
  private readonly demandes = inject(DemandeService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly serviceId = Number(inject(ActivatedRoute).snapshot.paramMap.get('serviceId'));

  protected readonly service = signal<ServiceMunicipal | null>(null);
  protected readonly champs = signal<ChampFormulaire[]>([]);
  protected readonly brouillonId = signal<number | null>(null);
  protected readonly chargement = signal(true);
  protected readonly creation = signal(false);
  protected readonly erreur = signal<string | null>(null);

  protected readonly pieces = computed(() => this.champs().filter((c) => c.type === 'FICHIER'));
  protected readonly fil = computed<MaillonFil[]>(() => [
    { label: 'Les démarches', lien: '/demarches' },
    { label: this.service()?.nom ?? 'Nouvelle démarche' },
  ]);

  constructor() {
    forkJoin({
      service: this.catalogue.service(this.serviceId),
      champs: this.catalogue.formulaire(this.serviceId),
      // Les brouillons ne sont qu'une aide : leur échec ne bloque pas la page
      brouillons: this.citoyen.demandes('BROUILLON', 0, 50).pipe(catchError(() => of(null))),
    })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ({ service, champs, brouillons }) => {
          this.service.set(service);
          this.champs.set(champs);
          this.brouillonId.set(brouillons?.contenu.find((d) => d.serviceNom === service.nom)?.id ?? null);
          this.chargement.set(false);
        },
        error: (err: unknown) => {
          this.erreur.set(lireErreur(err).message);
          this.chargement.set(false);
        },
      });
  }

  protected commencer(): void {
    this.creation.set(true);
    this.erreur.set(null);
    this.demandes.creer(this.serviceId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => void this.router.navigate(['/espace/demandes', d.id]),
      error: (err: unknown) => {
        this.creation.set(false);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }
}
