import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

export interface MaillonFil { label: string; lien?: string; }

/** Bandeau de titre menthe avec fil d'Ariane, en tête des pages intérieures. */
@Component({
  selector: 'app-page-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  template: `
    <section class="hero-band">
      <div class="container interne">
        <div>
          <h1>{{ titre() }}</h1>
          <nav class="fil" aria-label="Fil d'Ariane">
            <a routerLink="/" aria-label="Accueil"><mat-icon>home</mat-icon></a>
            @for (m of fil(); track m.label) {
              <mat-icon class="sep">chevron_right</mat-icon>
              @if (m.lien) { <a [routerLink]="m.lien">{{ m.label }}</a> } @else { <span>{{ m.label }}</span> }
            }
          </nav>
        </div>
        <svg class="empreinte" viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id="degrade-empreinte" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#0a9a3c" /><stop offset="1" stop-color="#f9c933" />
            </linearGradient>
          </defs>
          <g fill="none" stroke="url(#degrade-empreinte)" stroke-width="5" stroke-linecap="round" opacity=".55">
            <circle cx="60" cy="60" r="52" stroke-dasharray="190 70" />
            <circle cx="60" cy="60" r="40" stroke-dasharray="150 60" transform="rotate(70 60 60)" />
            <circle cx="60" cy="60" r="28" stroke-dasharray="110 50" transform="rotate(150 60 60)" />
            <circle cx="60" cy="60" r="16" stroke-dasharray="60 40" transform="rotate(230 60 60)" />
          </g>
        </svg>
      </div>
    </section>
  `,
  styles: [`
    .interne { display: flex; align-items: center; justify-content: space-between; gap: 24px; min-height: 160px; padding-block: 28px; }
    h1 { margin-bottom: 14px; }
    .fil { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; font-size: .95rem; }
    .fil a { display: inline-flex; color: var(--c-ink); text-decoration: none; }
    .fil a:hover { text-decoration: underline; }
    .fil .sep { font-size: 20px; width: 20px; height: 20px; color: var(--c-muted); }
    .empreinte { width: 120px; height: 120px; flex-shrink: 0; }
    @media (max-width: 640px) { .empreinte { display: none; } }
  `],
})
export class PageHeroComponent {
  readonly titre = input.required<string>();
  readonly fil = input<MaillonFil[]>([]);
}
