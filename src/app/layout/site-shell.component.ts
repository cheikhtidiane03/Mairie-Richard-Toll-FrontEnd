import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../core/auth/auth.service';
import { APP_CONFIG } from '../core/config/app-config';
import { NotificationsService } from '../core/services/notifications.service';
import { AssistantWidgetComponent } from '../features/assistant/assistant-widget.component';
import { BasculeThemeComponent } from '../shared/bascule-theme.component';
import { LogoComponent } from '../shared/logo.component';

/** Cadre commun du site : en-tête, contenu de la page, pied de page. */
@Component({
  selector: 'app-site-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, MatMenuModule, LogoComponent, AssistantWidgetComponent, BasculeThemeComponent],
  template: `
    <a class="evitement" href="#contenu">Aller au contenu</a>
    <header class="entete">
      <div class="container entete-interne">
        <a routerLink="/" class="marque" aria-label="Accueil"><app-logo /></a>
        <nav class="nav" [class.ouvert]="menuOuvert()" aria-label="Navigation principale">
          <a routerLink="/" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }" (click)="menuOuvert.set(false)">Accueil</a>
          <a routerLink="/demarches" routerLinkActive="actif" (click)="menuOuvert.set(false)">Les démarches</a>
          <a routerLink="/aide" routerLinkActive="actif" (click)="menuOuvert.set(false)">Aide et support</a>
        </nav>
        <div class="actions">
          <app-bascule-theme />
          @if (auth.estConnecte()) {
            <a class="cloche" routerLink="/notifications" aria-label="Notifications">
              <mat-icon>notifications</mat-icon>
              @if (nonLues() > 0) { <span class="pastille">{{ nonLues() > 99 ? '99+' : nonLues() }}</span> }
            </a>
            <button type="button" class="utilisateur" [matMenuTriggerFor]="menuUtilisateur">
              <span class="avatar">{{ auth.initiales() }}</span>
              <span class="nom">{{ nomComplet() }}</span>
              <mat-icon>expand_more</mat-icon>
            </button>
            <mat-menu #menuUtilisateur="matMenu" xPosition="before">
              @for (m of menu(); track m.lien) {
                <a mat-menu-item [routerLink]="m.lien"><mat-icon>{{ m.icone }}</mat-icon><span>{{ m.libelle }}</span></a>
              }
              <button mat-menu-item type="button" (click)="auth.deconnexion()"><mat-icon>logout</mat-icon><span>Se déconnecter</span></button>
            </mat-menu>
          } @else {
            <a class="connexion" routerLink="/connexion">Se connecter</a>
            <a class="btn btn-primary btn-sm" routerLink="/inscription">Créer un compte</a>
          }
          <button type="button" class="burger" (click)="menuOuvert.set(!menuOuvert())" [attr.aria-expanded]="menuOuvert()" aria-label="Menu">
            <mat-icon>{{ menuOuvert() ? 'close' : 'menu' }}</mat-icon>
          </button>
        </div>
      </div>
    </header>

    <main id="contenu"><router-outlet /></main>

    <footer class="pied">
      <div class="filet" aria-hidden="true"></div>
      <div class="container pied-grille">
        <div>
          <app-logo [inverse]="true" />
          <p class="pied-texte">Effectuez vos démarches municipales en ligne : déposez, payez et suivez vos demandes sans vous déplacer.</p>
        </div>
        <div>
          <h4>Démarches</h4>
          <a routerLink="/demarches">Toutes les démarches</a>
          <a routerLink="/espace">Mes demandes</a>
        </div>
        <div>
          <h4>Assistance</h4>
          <a routerLink="/aide">Aide et support</a>
          <a [href]="'mailto:' + contact.email">{{ contact.email }}</a>
          <a [href]="'tel:' + telephoneBrut">{{ contact.telephone }}</a>
        </div>
        <div>
          <h4>Informations</h4>
          <a routerLink="/mentions-legales">Mentions légales</a>
          <a routerLink="/confidentialite">Confidentialité</a>
        </div>
      </div>
      <div class="container pied-bas">© {{ annee }} Mairie de {{ commune }}. Tous droits réservés.</div>
    </footer>
    @if (assistantVisible()) { <app-assistant-widget /> }
  `,
  styles: [`
    :host { display: block; }
    .evitement { position: absolute; left: -999px; top: 8px; z-index: 100; padding: 8px 14px; background: var(--c-card); border-radius: 8px; }
    .evitement:focus { left: 8px; }
    .entete { position: sticky; top: 0; z-index: 50; background: var(--c-card); border-bottom: 1px solid var(--c-line); }
    .entete-interne { display: flex; align-items: center; gap: 28px; min-height: 76px; }
    .marque { display: inline-flex; text-decoration: none; }
    .nav { display: flex; align-items: center; gap: 28px; margin-right: auto; }
    .nav a { color: var(--c-ink); font-weight: 500; text-decoration: none; padding: 6px 0; border-bottom: 2px solid transparent; }
    .nav a:hover { color: var(--c-green); }
    .nav a.actif { color: var(--c-green); border-bottom-color: var(--c-green); }
    .actions { display: flex; align-items: center; gap: 14px; }
    .connexion { color: var(--c-ink); font-weight: 500; text-decoration: none; }
    .connexion:hover { color: var(--c-green); }
    .cloche { position: relative; display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--c-line); border-radius: 12px; color: var(--c-ink); }
    .pastille { position: absolute; top: -6px; right: -6px; min-width: 20px; padding: 1px 5px; border-radius: 999px; background: var(--c-red); color: #fff; font-size: .72rem; font-weight: 700; text-align: center; }
    .utilisateur { display: inline-flex; align-items: center; gap: 10px; padding: 0; border: 0; background: none; font: inherit; cursor: pointer; }
    .avatar { display: grid; place-items: center; width: 44px; height: 44px; border: 2px solid var(--c-green); border-radius: 50%; font-weight: 700; }
    .burger { display: none; place-items: center; width: 44px; height: 44px; border: 1px solid var(--c-line); border-radius: 12px; background: var(--c-card); cursor: pointer; }
    @media (max-width: 900px) {
      .burger { display: grid; }
      .nav { display: none; position: absolute; top: 100%; left: 0; right: 0; flex-direction: column; align-items: flex-start; gap: 4px; margin: 0; padding: 12px 24px 20px; background: var(--c-card); border-bottom: 1px solid var(--c-line); }
      .nav.ouvert { display: flex; }
      .nom { display: none; }
      .actions { margin-left: auto; }
      .connexion { display: none; }
    }
    .pied { margin-top: 64px; background: #141414; color: #e8e8e8; }
    .filet { height: 5px; background: linear-gradient(90deg, #0a9a3c 0 33%, #f9c933 33% 66%, #d92d20 66%); }
    .pied-grille { display: grid; grid-template-columns: 2fr 1fr 1.4fr 1.2fr; gap: 40px; padding-block: 44px 28px; }
    .pied-texte { margin-top: 14px; max-width: 360px; color: #b5b5b5; }
    .pied h4 { margin-bottom: 14px; color: #fff; font-size: 1.05rem; }
    .pied a { display: block; margin-bottom: 8px; color: #e8e8e8; text-decoration: none; }
    .pied a:hover { color: var(--c-yellow); text-decoration: underline; }
    .pied-bas { padding-block: 18px 26px; border-top: 1px solid #2c2c2c; color: #9a9a9a; font-size: .9rem; }
    @media (max-width: 760px) { .pied-grille { grid-template-columns: 1fr; gap: 28px; } }
  `],
})
export class SiteShellComponent {
  protected readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationsService);

  protected readonly menuOuvert = signal(false);
  protected readonly nonLues = signal(0);
  protected readonly contact = APP_CONFIG.contact;
  protected readonly telephoneBrut = APP_CONFIG.contact.telephone.replace(/\s+/g, '');
  protected readonly commune = APP_CONFIG.commune;
  protected readonly annee = new Date().getFullYear();
  /** L'assistant s'adresse aux visiteurs et aux citoyens, pas au personnel. */
  protected readonly assistantVisible = computed(() => {
    const role = this.auth.role();
    return role === null || role === 'CITOYEN';
  });

  protected readonly accueil = computed(() => {
    const role = this.auth.role();
    return role ? this.auth.accueilPour(role) : '/';
  });
  /** Entrées du menu utilisateur, selon le profil. */
  protected readonly menu = computed(() => {
    const role = this.auth.role();
    if (!role) {
      return [];
    }
    const entrees = [{ libelle: role === 'CHEF_SERVICE' ? 'Pilotage du service' : 'Tableau de bord', icone: 'dashboard', lien: this.auth.accueilPour(role) }];
    if (role === 'CITOYEN') {
      entrees.push(
        { libelle: 'Mes démarches', icone: 'folder_open', lien: '/espace/demandes' },
        { libelle: 'Mes réclamations', icone: 'report', lien: '/espace/reclamations' },
      );
    }
    if (role === 'ADMINISTRATEUR') {
      entrees.push(
        { libelle: 'Services et formulaires', icone: 'tune', lien: '/admin/services' },
        { libelle: 'Comptes', icone: 'group', lien: '/admin/comptes' },
        { libelle: "Journal d'audit", icone: 'history', lien: '/admin/audit' },
      );
    }
    if (role === 'AGENT_ACCUEIL') {
      entrees.push({ libelle: 'Citoyens', icone: 'person_search', lien: '/accueil/citoyens' });
    }
    if (role === 'AGENT' || role === 'CHEF_SERVICE') {
      entrees.push(
        { libelle: 'Demandes à traiter', icone: 'inbox', lien: '/agent/demandes' },
        { libelle: 'Réclamations', icone: 'report', lien: '/agent/reclamations' },
      );
    }
    entrees.push(
      { libelle: 'Notifications', icone: 'notifications', lien: '/notifications' },
      { libelle: 'Paramètres du profil', icone: 'settings', lien: '/profil' },
    );
    return entrees;
  });
  protected readonly nomComplet = computed(() => {
    const u = this.auth.user();
    return u ? `${u.prenom} ${u.nom}` : '';
  });

  constructor() {
    const rafraichir = (): void => {
      if (!this.auth.estConnecte()) {
        this.nonLues.set(0);
        return;
      }
      this.notifications.compteur().subscribe({
        next: (c) => this.nonLues.set(c.nonLues),
        error: () => undefined,
      });
    };
    // À la connexion et à la déconnexion, puis toutes les minutes
    effect(() => {
      this.auth.estConnecte();
      untracked(rafraichir);
    });
    const minuteur = setInterval(rafraichir, 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(minuteur));
  }
}
