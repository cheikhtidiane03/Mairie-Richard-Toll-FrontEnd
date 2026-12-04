import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PageResponse } from '../../core/models/api.models';
import { Reclamation, StatutReclamation } from '../../core/models/demande.models';
import { ReclamationService } from '../../core/services/reclamation.service';
import { lireErreur } from '../../core/util/api-error';
import { PageHeroComponent } from '../../shared/page-hero.component';
import { CLASSES_RECLAMATION, LIBELLES_RECLAMATION } from '../../shared/statut-reclamation';

@Component({
  selector: 'app-reclamations-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, PageHeroComponent],
  template: `
    <app-page-hero titre="Mes réclamations" [fil]="[{ label: 'Mon espace', lien: '/espace' }, { label: 'Mes réclamations' }]" />
    <div class="container page">
      <div class="barre">
        <select class="input filtre" #s (change)="filtrer(s.value)" aria-label="Filtrer par état">
          <option value="">Toutes les réclamations</option>
          @for (st of statuts; track st) { <option [value]="st">{{ libelle[st] }}</option> }
        </select>
        <p class="muted">Pour déposer une réclamation, ouvrez la demande concernée.</p>
      </div>

      @if (chargement()) {
        <div class="spinner" role="status" aria-label="Chargement"></div>
      } @else if (erreur()) {
        <p class="alert alert-error">{{ erreur() }}</p>
      } @else if (resultat(); as r) {
        @for (x of r.contenu; track x.id) {
          <article class="card reclamation">
            <p class="tete"><strong>{{ x.objet }}</strong><span class="badge" [class]="classe[x.statut]">{{ libelle[x.statut] }}</span></p>
            <p class="muted petit">
              Demande <a [routerLink]="['/espace/demandes', x.demandeId]">n° {{ x.demandeId }} · {{ x.serviceNom }}</a>
              · déposée le {{ x.dateCreation | date: 'dd/MM/yyyy' }}
            </p>
            <p class="texte">{{ x.description }}</p>
            @if (x.reponse) {
              <div class="reponse"><strong>Réponse de la mairie</strong>
                @if (x.dateReponse) { <small class="muted"> · le {{ x.dateReponse | date: 'dd/MM/yyyy' }}</small> }
                <p>{{ x.reponse }}</p></div>
            }
          </article>
        } @empty {
          <p class="vide">Aucune réclamation.</p>
        }
        @if (r.totalPages > 1) {
          <nav class="pagination" aria-label="Pagination">
            <button type="button" class="btn btn-outline btn-sm" [disabled]="r.premiere" (click)="charger(r.page - 1)">Précédent</button>
            <span>Page {{ r.page + 1 }} sur {{ r.totalPages }}</span>
            <button type="button" class="btn btn-outline btn-sm" [disabled]="r.derniere" (click)="charger(r.page + 1)">Suivant</button>
          </nav>
        }
      }
    </div>
  `,
  styles: [`
    .page { max-width: 860px; padding-block: 28px 8px; }
    .barre { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
    .barre p { margin: 0; }
    .filtre { width: auto; min-width: 240px; }
    .reclamation { margin-bottom: 16px; }
    .tete { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0; }
    .petit { margin: 2px 0 10px; font-size: .9rem; }
    .texte { white-space: pre-wrap; }
    .reponse { padding: 10px 14px; border-radius: 12px; background: var(--c-mint); }
    .reponse p { margin: 4px 0 0; white-space: pre-wrap; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 16px; }
  `],
})
export class ReclamationsPageComponent {
  private readonly api = inject(ReclamationService);
  private readonly destroyRef = inject(DestroyRef);
  private sequence = 0;
  private statut: StatutReclamation | null = null;

  protected readonly statuts: StatutReclamation[] = ['OUVERTE', 'EN_COURS', 'RESOLUE', 'REJETEE'];
  protected readonly libelle = LIBELLES_RECLAMATION;
  protected readonly classe = CLASSES_RECLAMATION;
  protected readonly resultat = signal<PageResponse<Reclamation> | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);

  constructor() {
    this.charger(0);
  }

  protected filtrer(valeur: string): void {
    this.statut = valeur ? (valeur as StatutReclamation) : null;
    this.charger(0);
  }

  protected charger(page: number): void {
    const numero = ++this.sequence;
    this.chargement.set(true);
    this.erreur.set(null);
    this.api.lister(this.statut, page, 10).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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
