import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { IllustrationComponent } from '../shared/illustration.component';
import { LogoComponent } from '../shared/logo.component';

/** Page d'authentification en deux colonnes : formulaire à gauche, illustration à droite. */
@Component({
  selector: 'app-auth-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, LogoComponent, IllustrationComponent],
  template: `
    <div class="auth">
      <div class="colonne">
        <header class="haut">
          <a routerLink="/" aria-label="Accueil"><app-logo /></a>
          <a routerLink="/" class="retour"><mat-icon>arrow_back</mat-icon> Retour à l'accueil</a>
        </header>
        <div class="carte">
          <p class="salut">Dalal ak Jamm ci Richard-Toll</p>
          <ng-content />
        </div>
      </div>
      <aside class="art" aria-hidden="true"><app-illustration /></aside>
    </div>
  `,
  styles: [`
    .auth { display: grid; grid-template-columns: minmax(0, 640px) 1fr; min-height: 100vh; overflow: hidden; }
    .colonne { padding: 28px 36px 48px; }
    .haut { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 28px; }
    .haut a { text-decoration: none; }
    .retour { display: inline-flex; align-items: center; gap: 8px; padding: 6px 16px 6px 6px; border: 1px solid var(--c-ink); border-radius: 999px; color: var(--c-ink); font-weight: 500; }
    .retour mat-icon { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--c-green); color: #fff; }
    .carte { max-width: 560px; margin-inline: auto; padding: 36px 40px; border: 1px solid var(--c-line); border-radius: var(--radius-lg); background: var(--c-card); }
    .salut { margin: 0 0 6px; text-align: center; color: var(--c-green); font-weight: 600; font-size: 1.1rem; }
    .art { display: grid; align-items: center; justify-items: center; padding: 24px; }
    .art app-illustration { width: min(520px, 100%); }
    @media (max-width: 1000px) { .auth { grid-template-columns: 1fr; } .art { display: none; } }
    @media (max-width: 560px) { .colonne { padding: 20px 14px 36px; } .carte { padding: 26px 20px; } .retour span { display: none; } }
  `],
})
export class AuthLayoutComponent {}
