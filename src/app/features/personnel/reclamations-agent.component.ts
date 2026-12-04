import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PageResponse } from '../../core/models/api.models';
import { StatutReclamation } from '../../core/models/demande.models';
import { ReclamationAgent } from '../../core/models/personnel.models';
import { ReclamationPersonnelService } from '../../core/services/reclamation-personnel.service';
import { lireErreur } from '../../core/util/api-error';
import { PageHeroComponent } from '../../shared/page-hero.component';
import { LIBELLES_RECLAMATION } from '../../shared/statut-reclamation';
import { ReclamationAgentCarteComponent } from './reclamation-agent-carte.component';

@Component({
  selector: 'app-reclamations-agent',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeroComponent, ReclamationAgentCarteComponent],
  template: `
    <app-page-hero titre="Réclamations" [fil]="[{ label: 'Réclamations' }]" />
    <div class="container page">
      <div class="barre">
        <select class="input filtre" #s (change)="filtrer(s.value)" aria-label="Filtrer par état">
          <option value="">Toutes les réclamations</option>
          @for (st of statuts; track st) { <option [value]="st">{{ libelle[st] }}</option> }
        </select>
      </div>

      @if (chargement()) {
        <div class="spinner" role="status" aria-label="Chargement"></div>
      } @else if (erreur()) {
        <p class="alert alert-error">{{ erreur() }}</p>
      } @else if (resultat(); as r) {
        @for (x of r.contenu; track x.id) {
          <div class="element"><app-reclamation-agent-carte [reclamation]="x" (modifiee)="remplacer($event)" /></div>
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
    .page { max-width: 900px; padding-block: 28px 8px; }
    .barre { margin-bottom: 16px; }
    .filtre { width: auto; min-width: 240px; }
    .element { margin-bottom: 16px; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 16px; }
  `],
})
export class ReclamationsAgentComponent {
  private readonly api = inject(ReclamationPersonnelService);
  private readonly destroyRef = inject(DestroyRef);
  private sequence = 0;
  private statut: StatutReclamation | null = null;

  protected readonly statuts: StatutReclamation[] = ['OUVERTE', 'EN_COURS', 'RESOLUE', 'REJETEE'];
  protected readonly libelle = LIBELLES_RECLAMATION;
  protected readonly resultat = signal<PageResponse<ReclamationAgent> | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);

  constructor() {
    this.charger(0);
  }

  protected filtrer(valeur: string): void {
    this.statut = valeur ? (valeur as StatutReclamation) : null;
    this.charger(0);
  }

  protected remplacer(maj: ReclamationAgent): void {
    this.resultat.update((r) => (r ? { ...r, contenu: r.contenu.map((x) => (x.id === maj.id ? maj : x)) } : r));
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
