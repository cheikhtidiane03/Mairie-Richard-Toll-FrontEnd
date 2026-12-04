import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

/** Cadre de l'espace d'administration : titre, onglets de navigation, puis la page choisie. */
@Component({
  selector: 'app-admin-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <section class="hero-band">
      <div class="container entete">
        <h1>Administration</h1>
        <nav class="onglets" aria-label="Sections de l'administration">
          <a routerLink="/admin" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }">Statistiques</a>
          <a routerLink="/admin/services" routerLinkActive="actif">Services</a>
          <a routerLink="/admin/categories" routerLinkActive="actif">Catégories</a>
          <a routerLink="/admin/comptes" routerLinkActive="actif">Comptes</a>
          <a routerLink="/admin/assistant" routerLinkActive="actif">Assistant</a>
          <a routerLink="/admin/audit" routerLinkActive="actif">Journal d'audit</a>
        </nav>
      </div>
    </section>
    <router-outlet />
  `,
  styles: [`
    .entete { padding-block: 26px 0; }
    h1 { margin-bottom: 14px; }
    .onglets { display: flex; gap: 4px; overflow-x: auto; }
    .onglets a { padding: 10px 18px; border-radius: 12px 12px 0 0; color: var(--c-ink); font-weight: 500; text-decoration: none; white-space: nowrap; }
    .onglets a:hover { background: rgba(255, 255, 255, .6); }
    .onglets a.actif { background: #fff; color: var(--c-green-dark); }
  `],
})
export class AdminLayoutComponent {}
