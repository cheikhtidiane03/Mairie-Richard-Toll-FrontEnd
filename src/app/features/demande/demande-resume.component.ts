import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { AccueilService } from '../../core/services/accueil.service';
import { PersonnelService } from '../../core/services/personnel.service';
import { MatIconModule } from '@angular/material/icon';
import { ChampDemande } from '../../core/models/demande.models';
import { DemandeService } from '../../core/services/demande.service';
import { formaterTaille } from '../../core/util/fichiers';

/** Lecture seule : les réponses du citoyen et ses pièces (téléchargeables). */
@Component({
  selector: 'app-demande-resume',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <dl class="liste">
      @for (c of champs(); track c.cle) {
        <div class="ligne">
          <dt>{{ c.libelle }}</dt>
          <dd>
            @if (c.type === 'FICHIER') {
              @if (c.piece; as p) {
                <button type="button" class="fichier" (click)="telecharger(c.cle, p.nomOriginal)">
                  <mat-icon>attach_file</mat-icon>{{ p.nomOriginal }} <small>({{ taille(p.tailleOctets) }})</small>
                </button>
              } @else {
                <span class="muted">Non fournie</span>
              }
            } @else if (c.valeur) {
              <span class="valeur">{{ c.valeur }}</span>
            } @else {
              <span class="muted">Non renseigné</span>
            }
          </dd>
        </div>
      } @empty {
        <p class="muted">Aucune information n'est demandée pour cette démarche.</p>
      }
    </dl>
  `,
  styles: [`
    .liste { margin: 0; }
    .ligne { display: grid; grid-template-columns: 200px 1fr; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--c-line); }
    .ligne:last-child { border-bottom: 0; }
    dt { color: var(--c-muted); }
    dd { margin: 0; word-break: break-word; }
    .valeur { white-space: pre-wrap; }
    .fichier { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border: 1px solid var(--c-line); border-radius: 999px; background: var(--c-surface); font: inherit; cursor: pointer; }
    .fichier:hover { border-color: var(--c-green); }
    @media (max-width: 560px) { .ligne { grid-template-columns: 1fr; gap: 2px; } }
  `],
})
export class DemandeResumeComponent {
  readonly demandeId = input.required<number>();
  readonly champs = input.required<ChampDemande[]>();
  /** Citoyen ou personnel : le téléchargement d'une pièce n'utilise pas la même route. */
  readonly espace = input<'citoyen' | 'agent' | 'accueil'>('citoyen');
  private readonly api = inject(DemandeService);
  private readonly personnel = inject(PersonnelService);
  private readonly accueil = inject(AccueilService);
  protected readonly taille = formaterTaille;

  protected telecharger(cle: string, nom: string): void {
    if (this.espace() === 'agent') {
      this.personnel.telechargerPiece(this.demandeId(), cle, nom);
    } else if (this.espace() === 'accueil') {
      this.accueil.telechargerPiece(this.demandeId(), cle, nom);
    } else {
      this.api.telechargerPiece(this.demandeId(), cle, nom);
    }
  }
}
