import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Logo provisoire de la commune : à remplacer par le blason ou le logo officiel de la mairie. */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="logo" [class.inverse]="inverse()">
      <svg class="marque" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#0a9a3c" />
        <path d="M10 33c5-9 11-13 20-14" stroke="#f9c933" stroke-width="3" fill="none" stroke-linecap="round" />
        <text x="24" y="31" text-anchor="middle" font-size="17" font-weight="700" fill="#fff" font-family="Outfit, sans-serif">RT</text>
      </svg>
      @if (!sansTexte()) { <span class="texte"><strong>Richard-Toll</strong><small>{{ sousTitre() }}</small></span> }
    </span>
  `,
  styles: [`
    .logo { display: inline-flex; align-items: center; gap: 10px; color: var(--c-ink); }
    .logo.inverse { color: #fff; }
    .marque { width: 42px; height: 42px; }
    .texte { display: flex; flex-direction: column; line-height: 1.1; }
    strong { font-size: 1.25rem; font-weight: 700; letter-spacing: -.02em; }
    small { font-size: .72rem; opacity: .75; }
  `],
})
export class LogoComponent {
  readonly inverse = input(false);
  readonly sansTexte = input(false);
  readonly sousTitre = input('Votre commune en ligne');
}
