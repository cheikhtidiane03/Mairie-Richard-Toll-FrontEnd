import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface PointHisto { jour: string; nombre: number; }

/** Histogramme simple (une barre par jour). */
@Component({
  selector: 'app-histogramme',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  template: `
    @if (points().length === 0) {
      <p class="muted">Aucune donnée sur la période.</p>
    } @else {
      <div class="barres" role="img" [attr.aria-label]="'Soumissions par jour, maximum ' + max()">
        @for (p of points(); track p.jour) {
          <div class="colonne" [title]="(p.jour | date: 'dd/MM/yyyy') + ' : ' + p.nombre">
            <span class="barre" [style.height.%]="hauteur(p.nombre)"></span>
          </div>
        }
      </div>
      <div class="axe"><span>{{ points()[0].jour | date: 'dd/MM' }}</span><span>maximum {{ max() }} / jour</span><span>{{ points()[points().length - 1].jour | date: 'dd/MM' }}</span></div>
    }
  `,
  styles: [`
    .barres { display: flex; align-items: flex-end; gap: 2px; height: 140px; padding-top: 6px; }
    .colonne { display: flex; align-items: flex-end; flex: 1; height: 100%; min-width: 2px; }
    .barre { display: block; width: 100%; min-height: 2px; border-radius: 3px 3px 0 0; background: var(--c-green); }
    .colonne:hover .barre { background: var(--c-green-deep); }
    .axe { display: flex; justify-content: space-between; margin-top: 6px; color: var(--c-muted); font-size: .85rem; }
  `],
})
export class HistogrammeComponent {
  readonly points = input.required<PointHisto[]>();
  protected readonly max = computed(() => Math.max(1, ...this.points().map((p) => p.nombre)));
  protected hauteur(n: number): number {
    return Math.round((n / this.max()) * 100);
  }
}
