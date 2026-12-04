import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { DemandeResume, PageResponse, StatutDemande } from '../../core/models/api.models';
import { CitoyenService } from '../../core/services/citoyen.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';
import { PageHeroComponent } from '../../shared/page-hero.component';
import { StatutBadgeComponent } from '../../shared/statut-badge.component';
import { LIBELLES_STATUT, LISTE_STATUTS } from '../../shared/statut-demande';

@Component({
  selector: 'app-mes-demandes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, MatIconModule, FcfaPipe, PageHeroComponent, StatutBadgeComponent],
  template: `
    <app-page-hero titre="Mes démarches" [fil]="[{ label: 'Mon espace', lien: '/espace' }, { label: 'Mes démarches' }]" />
    <div class="container page">
      <div class="barre">
        <select class="input filtre" #s (change)="filtrer(s.value)" aria-label="Filtrer par état">
          <option value="">Tous les états</option>
          @for (st of statuts; track st) { <option [value]="st">{{ libelles[st] }}</option> }
        </select>
        <a class="btn btn-primary" routerLink="/demarches"><mat-icon>add</mat-icon> Nouvelle démarche</a>
      </div>

      <section class="card liste" aria-live="polite">
        @if (chargement()) {
          <div class="spinner" role="status" aria-label="Chargement"></div>
        } @else if (erreur()) {
          <p class="alert alert-error">{{ erreur() }}</p>
        } @else if (resultat(); as r) {
          @for (d of r.contenu; track d.id) {
            <a class="ligne" [routerLink]="['/espace/demandes', d.id]">
              <span class="info"><strong>{{ d.serviceNom }}</strong><small>N° {{ d.id }} · créée le {{ d.dateCreation | date: 'dd/MM/yyyy' }}</small></span>
              <span class="droite"><span>{{ d.montant | fcfa }}</span><app-statut-badge [statut]="d.statut" /></span>
            </a>
          } @empty {
            <div class="vide-mini"><mat-icon>folder_open</mat-icon><p>Aucune démarche trouvée</p></div>
          }
          @if (r.totalPages > 1) {
            <nav class="pagination" aria-label="Pagination">
              <button type="button" class="btn btn-outline btn-sm" [disabled]="r.premiere" (click)="aller(r.page - 1)">Précédent</button>
              <span>Page {{ r.page + 1 }} sur {{ r.totalPages }}</span>
              <button type="button" class="btn btn-outline btn-sm" [disabled]="r.derniere" (click)="aller(r.page + 1)">Suivant</button>
            </nav>
          }
        }
      </section>
    </div>
  `,
  styles: [`
    .page { padding-block: 28px 8px; }
    .barre { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
    .filtre { width: auto; min-width: 220px; }
    .liste { padding: 0; overflow: hidden; }
    .ligne { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 22px; border-bottom: 1px solid var(--c-line); color: var(--c-ink); text-decoration: none; }
    .ligne:hover { background: var(--c-surface); }
    .info small { display: block; color: var(--c-muted); }
    .droite { display: flex; align-items: center; gap: 14px; }
    @media (max-width: 560px) { .ligne { flex-direction: column; align-items: flex-start; } }
    .vide-mini { padding: 40px 20px; text-align: center; color: var(--c-muted); }
    .vide-mini mat-icon { width: 40px; height: 40px; font-size: 36px; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 16px; }
  `],
})
export class MesDemandesComponent {
  private readonly api = inject(CitoyenService);
  private readonly destroyRef = inject(DestroyRef);
  private sequence = 0;
  private statut: StatutDemande | null = null;

  protected readonly statuts = LISTE_STATUTS;
  protected readonly libelles = LIBELLES_STATUT;
  protected readonly resultat = signal<PageResponse<DemandeResume> | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);

  constructor() {
    this.charger(0);
  }

  protected filtrer(valeur: string): void {
    this.statut = valeur ? (valeur as StatutDemande) : null;
    this.charger(0);
  }

  protected aller(page: number): void {
    this.charger(page);
  }

  private charger(page: number): void {
    const numero = ++this.sequence; // ignore les réponses arrivées en retard
    this.chargement.set(true);
    this.erreur.set(null);
    this.api.demandes(this.statut, page, 10).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        if (numero === this.sequence) {
          this.resultat.set(r);
          this.chargement.set(false);
        }
      },
      error: (err: unknown) => {
        if (numero === this.sequence) {
          this.erreur.set(lireErreur(err).message);
          this.chargement.set(false);
        }
      },
    });
  }
}
