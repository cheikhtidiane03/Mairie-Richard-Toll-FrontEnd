import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface LigneBarre { libelle: string; valeur: number; detail?: string; }

/** Liste de barres horizontales proportionnelles (statistiques). */
@Component({
  selector: 'app-barres',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (l of lignes(); track l.libelle) {
      <div class="ligne">
        <span class="libelle" [title]="l.libelle">{{ l.libelle }}</span>
        <span class="piste" aria-hidden="true"><span class="rempli" [style.width.%]="largeur(l.valeur)"></span></span>
        <strong class="valeur">{{ l.detail ?? l.valeur }}</strong>
      </div>
    } @empty {
      <p class="muted">Aucune donnée sur la période.</p>
    }
  `,
  styles: [`
    .ligne { display: grid; grid-template-columns: minmax(120px, 1.3fr) 2fr minmax(40px, auto); align-items: center; gap: 12px; padding: 6px 0; }
    .libelle { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .piste { height: 12px; border-radius: 999px; background: var(--c-surface); overflow: hidden; }
    .rempli { display: block; height: 100%; border-radius: 999px; background: var(--c-green); }
    .valeur { text-align: right; }
    @media (max-width: 560px) { .ligne { grid-template-columns: 1fr auto; } .piste { display: none; } }
  `],
})
export class BarresComponent {
  readonly lignes = input.required<LigneBarre[]>();
  private readonly max = computed(() => Math.max(1, ...this.lignes().map((l) => l.valeur)));
  protected largeur(valeur: number): number {
    return Math.round((valeur / this.max()) * 100);
  }
}
