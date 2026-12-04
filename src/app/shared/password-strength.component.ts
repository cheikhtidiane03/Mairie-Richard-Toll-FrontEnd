import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { evaluerMotDePasse } from './password-rules';

/** Barre de force et liste des règles du mot de passe, affichées pendant la saisie. */
@Component({
  selector: 'app-password-strength',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    @if (valeur().length > 0) {
      <p class="titre">Force du mot de passe</p>
      <div class="barres" [class]="'barres niveau-' + ev().niveau"><span></span><span></span><span></span></div>
      <p class="niveau" [class]="'niveau niveau-' + ev().niveau">{{ ev().libelle }}</p>
    }
    <p class="regles-titre">Le mot de passe doit contenir :</p>
    <ul class="regles">
      @for (r of ev().regles; track r.libelle) {
        <li [class.ok]="r.ok"><mat-icon>{{ r.ok ? 'check_circle' : 'cancel' }}</mat-icon> {{ r.libelle }}</li>
      }
    </ul>
  `,
  styles: [`
    .titre { margin: 0 0 6px; font-weight: 500; }
    .barres { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .barres span { height: 4px; border-radius: 4px; background: var(--c-line); }
    .barres.niveau-faible span:nth-child(1) { background: var(--c-red); }
    .barres.niveau-moyen span:nth-child(-n+2) { background: var(--c-orange); }
    .barres.niveau-fort span { background: var(--c-green); }
    .niveau { margin: 8px 0 14px; font-weight: 500; }
    .niveau.niveau-faible { color: var(--c-red); }
    .niveau.niveau-moyen { color: var(--c-orange); }
    .niveau.niveau-fort { color: var(--c-green); }
    .regles-titre { margin: 0 0 6px; color: var(--c-muted); font-size: .95rem; }
    .regles { margin: 0 0 18px; padding: 0; list-style: none; }
    .regles li { display: flex; align-items: center; gap: 8px; color: var(--c-red); font-size: .95rem; }
    .regles li.ok { color: var(--c-green); }
    .regles mat-icon { width: 20px; height: 20px; font-size: 20px; }
  `],
})
export class PasswordStrengthComponent {
  readonly valeur = input.required<string>();
  protected readonly ev = computed(() => evaluerMotDePasse(this.valeur()));
}
