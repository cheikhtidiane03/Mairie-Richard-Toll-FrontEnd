import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { APP_CONFIG } from '../core/config/app-config';

/** Deux cartes de contact (email et téléphone) : accueil et page d'aide. */
@Component({
  selector: 'app-assistance',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="cartes">
      <a class="carte menthe" [href]="'mailto:' + contact.email">
        <span class="rond"><mat-icon>mail</mat-icon></span>
        <span><small>Envoyer un email</small><strong>{{ contact.email }}</strong></span>
      </a>
      <a class="carte jaune" [href]="'tel:' + telephoneBrut">
        <span class="rond"><mat-icon>headset_mic</mat-icon></span>
        <span><small>Contacter la mairie</small><strong>{{ contact.telephone }}</strong><em>{{ contact.horaires }}</em></span>
      </a>
    </div>
  `,
  styles: [`
    .cartes { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    @media (max-width: 720px) { .cartes { grid-template-columns: 1fr; } }
    .carte { display: flex; align-items: center; gap: 18px; padding: 22px 26px; border-radius: 16px; color: var(--c-ink); text-decoration: none; border: 1px solid transparent; }
    .carte.menthe { background: var(--c-mint); border-color: var(--c-green); }
    .carte.jaune { background: var(--c-yellow-soft); border-color: var(--c-yellow); }
    .rond { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: var(--c-card); border: 1px solid var(--c-line); flex-shrink: 0; }
    small { display: block; color: var(--c-muted); }
    strong { display: block; font-size: 1.25rem; word-break: break-word; }
    em { display: block; font-style: normal; color: var(--c-muted); font-size: .9rem; }
  `],
})
export class AssistanceComponent {
  protected readonly contact = APP_CONFIG.contact;
  protected readonly telephoneBrut = APP_CONFIG.contact.telephone.replace(/\s+/g, '');
}
