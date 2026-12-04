import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, computed, effect, inject, input, untracked, viewChild } from '@angular/core';
import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController, Filler, Legend,
  LineController, LineElement, LinearScale, PointElement, Tooltip,
} from 'chart.js';
import type { ChartConfiguration } from 'chart.js';
import { ACCENT_PAR_DEFAUT } from '../core/theme/theme';
import { ThemeService } from '../core/theme/theme.service';
import { CleCouleur, ORDRE_COULEURS, SerieGraphique, TypeGraphique, formaterNombre, hexVersRgba, paletteGraphique, resumeAccessible } from './graphique-util';

let enregistre = false;
/** Chart.js n'embarque que les éléments enregistrés : on n'enregistre que ceux dont on a besoin. */
function enregistrer(): void {
  if (enregistre) {
    return;
  }
  Chart.register(ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Filler, Legend, LineController, LineElement, LinearScale, PointElement, Tooltip);
  Chart.defaults.font.family = "'Outfit', system-ui, sans-serif";
  enregistre = true;
}

interface ContexteInfobulle { parsed: number | { x: number; y: number }; label: string; dataset: { label?: string }; }

/** Graphique Chart.js (ligne, barres, barres horizontales, anneau) qui suit le thème clair/sombre et la couleur d'accent. */
@Component({
  selector: 'app-graphique',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="zone" [style.height.px]="hauteur()"><canvas #canvas role="img" [attr.aria-label]="resume()"></canvas></div>`,
  styles: [`.zone { position: relative; width: 100%; } canvas { display: block; }`],
})
export class GraphiqueComponent implements OnDestroy {
  readonly type = input.required<TypeGraphique>();
  readonly libelles = input.required<string[]>();
  readonly series = input.required<SerieGraphique[]>();
  /** Décrit le graphique pour les lecteurs d'écran. */
  readonly titre = input('Graphique');
  /** Unité ajoutée aux valeurs dans les infobulles (par exemple FCFA). */
  readonly unite = input('');
  readonly hauteur = input(280);

  private readonly theme = inject(ThemeService);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private graphique: Chart | null = null;
  protected readonly resume = computed(() => resumeAccessible(this.titre(), this.libelles(), this.series(), this.unite()));

  constructor() {
    enregistrer();
    effect(() => {
      const zone = this.canvas();
      if (!zone) {
        return;
      }
      const config = this.construire();   // lit les entrées et le thème : le graphique est redessiné quand ils changent
      untracked(() => {
        this.graphique?.destroy();
        this.graphique = new Chart(zone.nativeElement, config);
      });
    });
  }

  ngOnDestroy(): void {
    this.graphique?.destroy();
  }

  private construire(): ChartConfiguration {
    const p = paletteGraphique(this.theme.sombre(), ACCENT_PAR_DEFAUT);
    const type = this.type(), libelles = this.libelles(), series = this.series(), unite = this.unite();
    const anneau = type === 'anneau', horizontal = type === 'barres-horizontales', ligne = type === 'ligne';
    const mouvementReduit = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const formater = (v: number): string => formaterNombre(v) + (unite ? ' ' + unite : '');

    const datasets = series.map((s, i) => {
      const cles: ListeCouleurs = s.couleurs ?? (anneau ? libelles.map((_, k) => ORDRE_COULEURS[k % ORDRE_COULEURS.length]) : [s.couleur ?? (series.length > 1 ? ORDRE_COULEURS[i % ORDRE_COULEURS.length] : 'accent')]);
      const couleurs = cles.map((c) => p[c]);
      if (anneau) {
        return { label: s.nom, data: s.valeurs, backgroundColor: couleurs, borderColor: p.fond, borderWidth: 2, hoverOffset: 6 };
      }
      if (ligne) {
        return { label: s.nom, data: s.valeurs, borderColor: couleurs[0], backgroundColor: hexVersRgba(couleurs[0], .16), fill: true, tension: .3, pointRadius: 2.5, pointHoverRadius: 5, borderWidth: 2 };
      }
      return { label: s.nom, data: s.valeurs, backgroundColor: couleurs.length === 1 ? couleurs[0] : couleurs, borderRadius: 6, maxBarThickness: 38 };
    });

    const axeValeurs = { beginAtZero: true, grid: { color: p.grille }, border: { display: false }, ticks: { color: p.texte, precision: 0 } };
    const axeCategories = { grid: { display: false }, border: { color: p.grille }, ticks: { color: p.texte, maxRotation: 0, autoSkip: true } };

    const config = {
      type: anneau ? 'doughnut' : ligne ? 'line' : 'bar',
      data: { labels: libelles, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: horizontal ? 'y' : 'x',
        cutout: anneau ? '66%' : undefined,
        animation: mouvementReduit ? false : { duration: 500 },
        interaction: { mode: anneau ? 'nearest' : 'index', intersect: anneau },
        plugins: {
          legend: { display: anneau || series.length > 1, position: anneau ? 'bottom' : 'top', labels: { color: p.texte, usePointStyle: true, boxWidth: 8, padding: 14, font: { size: 12 } } },
          tooltip: {
            callbacks: {
              label: (c: ContexteInfobulle): string => {
                const v = typeof c.parsed === 'number' ? c.parsed : horizontal ? c.parsed.x : c.parsed.y;
                const nom = anneau ? c.label : c.dataset.label;
                return nom ? `${nom} : ${formater(v)}` : formater(v);
              },
            },
          },
        },
        scales: anneau ? {} : horizontal ? { x: axeValeurs, y: axeCategories } : { x: axeCategories, y: axeValeurs },
      },
    };
    return config as unknown as ChartConfiguration;
  }
}

type ListeCouleurs = CleCouleur[];
