import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { NotificationsService } from '../core/services/notifications.service';
import { AssistantWidgetComponent } from '../features/assistant/assistant-widget.component';
import { BasculeThemeComponent } from '../shared/bascule-theme.component';
import { LogoComponent } from '../shared/logo.component';
import { EntreeMenu, construireMenu, libelleEspace, libelleProfil, lienDemande, numeroDemande, rechercherEntrees } from './navigation';

const CLE_REDUIT = 'mairie.menu.reduit';
interface Resultat { libelle: string; icone: string; lien: string; }

function lireReduit(): boolean {
  try { return localStorage.getItem(CLE_REDUIT) === '1'; } catch { return false; }
}

/** Cadre des espaces connectés : barre latérale à gauche, barre du haut, contenu de la page. */
@Component({
  selector: 'app-app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, LogoComponent, BasculeThemeComponent, AssistantWidgetComponent],
  host: { '(document:click)': 'clicExterieur($event)', '(keydown.escape)': 'fermerTout()' },
  template: `
    <a class="evitement" href="#contenu">Aller au contenu</a>
    <div class="app" [class.reduit]="reduit() && !mobile()" [class.tiroir-ouvert]="tiroirOuvert()">
      <aside class="lateral" id="menu-lateral" aria-label="Navigation de l’espace">
        <div class="marque">
          <a [routerLink]="accueil()" aria-label="Accueil de mon espace">
            <app-logo [inverse]="true" [sansTexte]="reduit() && !mobile()" [sousTitre]="espace()" />
          </a>
        </div>

        <nav class="menu" aria-label="Menu principal">
          @for (g of groupes(); track g.titre) {
            <p class="groupe">{{ g.titre }}</p>
            @for (e of g.entrees; track e.lien) {
              <a class="entree" [routerLink]="e.lien" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: e.exact === true }"
                 [attr.title]="reduit() && !mobile() ? e.libelle : null">
                <mat-icon>{{ e.icone }}</mat-icon>
                <span class="libelle">{{ e.libelle }}</span>
                @if (e.lien === '/notifications' && nonLues() > 0) { <span class="pastille">{{ nonLues() > 99 ? '99+' : nonLues() }}</span> }
              </a>
            }
          }
        </nav>

        <div class="carte-compte">
          <span class="avatar">{{ auth.initiales() }}</span>
          <span class="carte-texte"><strong>{{ nomComplet() }}</strong><small>{{ profil() }}</small></span>
          <button type="button" class="deconnexion" (click)="auth.deconnexion()" aria-label="Se déconnecter" title="Se déconnecter"><mat-icon>logout</mat-icon></button>
        </div>
      </aside>
      <div class="voile" (click)="tiroirOuvert.set(false)" aria-hidden="true"></div>

      <div class="principal">
        <header class="barre">
          <button type="button" class="icone-btn" (click)="basculerMenu()" aria-controls="menu-lateral"
                  [attr.aria-expanded]="mobile() ? tiroirOuvert() : !reduit()" aria-label="Afficher ou masquer le menu">
            <mat-icon>{{ mobile() ? 'menu' : (reduit() ? 'left_panel_open' : 'left_panel_close') }}</mat-icon>
          </button>

          <div class="recherche">
            <mat-icon class="loupe">search</mat-icon>
            <input #champ type="search" autocomplete="off" placeholder="Aller à une page ou à une demande (n°)…" aria-label="Rechercher une page ou un numéro de demande"
                   [value]="requete()" (input)="requete.set(champ.value)" (keydown.enter)="ouvrirPremier()" />
            @if (resultats().length > 0) {
              <div class="resultats" role="listbox" aria-label="Résultats">
                @for (r of resultats(); track r.lien) {
                  <button type="button" role="option" class="resultat" (click)="aller(r.lien)"><mat-icon>{{ r.icone }}</mat-icon><span>{{ r.libelle }}</span></button>
                }
              </div>
            }
          </div>

          <div class="actions">
            <app-bascule-theme />
            <a class="icone-btn" routerLink="/notifications" aria-label="Notifications" title="Notifications">
              <mat-icon>notifications</mat-icon>
              @if (nonLues() > 0) { <span class="pastille-cloche">{{ nonLues() > 99 ? '99+' : nonLues() }}</span> }
            </a>
            <div class="compte">
              <button type="button" class="avatar-btn" (click)="menuCompte.set(!menuCompte())" aria-haspopup="menu" [attr.aria-expanded]="menuCompte()" aria-label="Mon compte">
                <span class="avatar">{{ auth.initiales() }}</span><mat-icon>expand_more</mat-icon>
              </button>
              @if (menuCompte()) {
                <div class="menu-compte" role="menu">
                  <div class="menu-entete"><strong>{{ nomComplet() }}</strong><small>{{ auth.user()?.email }}</small></div>
                  <a role="menuitem" routerLink="/profil"><mat-icon>settings</mat-icon> Paramètres du profil</a>
                  <a role="menuitem" routerLink="/notifications"><mat-icon>notifications</mat-icon> Notifications</a>
                  <a role="menuitem" routerLink="/aide"><mat-icon>help</mat-icon> Aide et support</a>
                  <button type="button" role="menuitem" (click)="auth.deconnexion()"><mat-icon>logout</mat-icon> Se déconnecter</button>
                </div>
              }
            </div>
          </div>
        </header>

        <main id="contenu" class="contenu"><router-outlet /></main>
        <footer class="pied-espace">
          <span>© {{ annee }} Mairie de Richard-Toll</span>
          <a routerLink="/mentions-legales">Mentions légales</a>
          <a routerLink="/confidentialite">Confidentialité</a>
        </footer>
      </div>
    </div>
    @if (assistantVisible()) { <app-assistant-widget /> }
  `,
  styles: [`
    :host { display: block; }
    .evitement { position: absolute; left: -999px; top: 8px; z-index: 200; padding: 8px 14px; background: var(--c-card); border-radius: 8px; }
    .evitement:focus { left: 8px; }
    .app { --largeur: 236px; min-height: 100vh; background: var(--c-page); }
    .app.reduit { --largeur: 72px; }

    /* ---- barre latérale ---- */
    .lateral { position: fixed; inset: 0 auto 0 0; z-index: 90; display: flex; flex-direction: column; width: var(--largeur); background: var(--c-side); color: var(--c-side-ink); transition: width .2s ease, transform .25s ease; }
    .marque { padding: 16px 16px 6px; }
    .marque a { display: inline-block; text-decoration: none; }
    .menu { flex: 1; min-height: 0; padding: 2px 12px; overflow: hidden; }
    .groupe { margin: clamp(6px, 1.4vh, 12px) 8px 3px; color: var(--c-side-muted); font-size: .72rem; font-weight: 600; letter-spacing: .07em; text-transform: uppercase; white-space: nowrap; }
    .entree { position: relative; display: flex; align-items: center; gap: 12px; margin-bottom: 2px; padding: clamp(6px, 1.1vh, 10px) 12px; border-radius: 10px; color: var(--c-side-ink); font-size: .95rem; font-weight: 500; text-decoration: none; white-space: nowrap; }
    .entree:hover { background: rgba(255, 255, 255, .07); color: #fff; }
    .entree.actif { background: color-mix(in srgb, var(--c-green) 28%, transparent); color: #fff; }
    .entree.actif::before { content: ''; position: absolute; left: -12px; top: 7px; bottom: 7px; width: 4px; border-radius: 0 5px 5px 0; background: var(--c-green); }
    .entree mat-icon { width: 22px; height: 22px; font-size: 22px; opacity: .9; }
    .pastille { margin-left: auto; min-width: 22px; padding: 1px 7px; border-radius: 999px; background: var(--c-red); color: #fff; font-size: .74rem; font-weight: 700; text-align: center; }
    .carte-compte { display: flex; align-items: center; gap: 10px; margin: 6px 12px 12px; padding: 9px 10px; border-radius: 14px; background: rgba(255, 255, 255, .07); }
    .avatar { display: inline-grid; place-items: center; flex-shrink: 0; width: 36px; height: 36px; border-radius: 50%; background: var(--c-green); color: #fff; font-size: .85rem; font-weight: 700; }
    .carte-texte { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.25; }
    .carte-texte strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #fff; font-size: .95rem; }
    .carte-texte small { color: var(--c-side-muted); }
    .deconnexion { display: grid; place-items: center; width: 38px; height: 38px; border: 0; border-radius: 10px; background: transparent; color: var(--c-side-ink); cursor: pointer; }
    .deconnexion:hover { background: rgba(255, 255, 255, .1); color: #fff; }
    .voile { display: none; }

    /* repliée : seulement les icônes */
    .reduit .marque { padding-inline: 14px; }
    .reduit .libelle, .reduit .carte-texte, .reduit .pastille { display: none; }
    .reduit .groupe { height: 1px; margin: 14px 10px; padding: 0; background: var(--c-side-line); font-size: 0; }
    .reduit .entree { justify-content: center; padding-inline: 0; }
    .reduit .entree.actif::before { left: -12px; }
    .reduit .carte-compte { flex-direction: column; margin-inline: 12px; padding: 10px 6px; }

    /* ---- zone principale ---- */
    .principal { margin-left: var(--largeur); min-height: 100vh; transition: margin-left .2s ease; }
    .barre { position: sticky; top: 0; z-index: 60; display: flex; align-items: center; gap: 12px; padding: 14px 24px; border-bottom: 1px solid var(--c-line); background: color-mix(in srgb, var(--c-page) 90%, transparent); backdrop-filter: blur(8px); }
    .icone-btn { position: relative; display: grid; place-items: center; width: 44px; height: 44px; flex-shrink: 0; border: 1px solid var(--c-line); border-radius: 12px; background: var(--c-card); color: var(--c-ink); cursor: pointer; text-decoration: none; }
    .icone-btn:hover { background: var(--c-surface); }
    .pastille-cloche { position: absolute; top: -6px; right: -6px; min-width: 20px; padding: 1px 5px; border-radius: 999px; background: var(--c-red); color: #fff; font-size: .72rem; font-weight: 700; text-align: center; }
    .recherche { position: relative; flex: 1; max-width: 560px; }
    .recherche input { width: 100%; min-height: 44px; padding: 8px 14px 8px 46px; border: 1px solid var(--c-line); border-radius: 12px; background: var(--c-card); color: var(--c-ink); font: inherit; }
    .recherche input:focus { border-color: var(--c-green); outline: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--c-green) 18%, transparent); }
    .loupe { position: absolute; left: 14px; top: 10px; color: var(--c-muted); pointer-events: none; }
    .resultats { position: absolute; top: calc(100% + 6px); left: 0; right: 0; z-index: 70; display: flex; flex-direction: column; padding: 6px; border: 1px solid var(--c-line); border-radius: 14px; background: var(--c-card); box-shadow: 0 12px 34px rgba(0, 0, 0, .2); }
    .resultat { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 0; border-radius: 10px; background: none; color: var(--c-ink); font: inherit; text-align: left; cursor: pointer; }
    .resultat:hover, .resultat:focus-visible { background: var(--c-mint); }
    .actions { display: flex; align-items: center; gap: 10px; margin-left: auto; }
    .compte { position: relative; }
    .avatar-btn { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 10px 0 6px; border: 1px solid var(--c-line); border-radius: 999px; background: var(--c-card); color: var(--c-ink); cursor: pointer; }
    .avatar-btn .avatar { width: 34px; height: 34px; background: var(--c-mint); color: var(--c-accent-ink); }
    .menu-compte { position: absolute; top: calc(100% + 10px); right: 0; z-index: 80; display: flex; flex-direction: column; min-width: 250px; padding: 8px; border: 1px solid var(--c-line); border-radius: 16px; background: var(--c-card); box-shadow: 0 12px 34px rgba(0, 0, 0, .22); }
    .menu-entete { display: flex; flex-direction: column; padding: 8px 12px 10px; border-bottom: 1px solid var(--c-line); margin-bottom: 6px; }
    .menu-entete small { color: var(--c-muted); }
    .menu-compte a, .menu-compte button { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 0; border-radius: 10px; background: none; color: var(--c-ink); font: inherit; text-align: left; text-decoration: none; cursor: pointer; }
    .menu-compte a:hover, .menu-compte button:hover { background: var(--c-surface); }
    .contenu { min-height: calc(100vh - 140px); padding-bottom: 32px; }
    .pied-espace { display: flex; flex-wrap: wrap; gap: 8px 20px; padding: 18px 24px; border-top: 1px solid var(--c-line); color: var(--c-muted); font-size: .88rem; }
    .pied-espace a { color: var(--c-muted); }
    .pied-espace a:hover { color: var(--c-accent-text); }

    /* ---- tablette et mobile : la barre latérale devient un tiroir ---- */
    @media (max-width: 900px) {
      .lateral { width: 260px; transform: translateX(-100%); box-shadow: none; }
      .tiroir-ouvert .lateral { transform: none; box-shadow: 0 0 40px rgba(0, 0, 0, .5); }
      .voile { position: fixed; inset: 0; z-index: 80; background: rgba(0, 0, 0, .5); }
      .tiroir-ouvert .voile { display: block; }
      .principal { margin-left: 0; }
      .barre { padding: 12px 16px; }
    }
    /* écrans peu hauts : on retire les titres de groupes pour que tout tienne sans défilement */
    @media (max-height: 700px) { .groupe { display: none; } .menu { padding-top: 8px; } .entree { padding-block: 6px; } }
    @media (max-height: 520px) { .carte-texte { display: none; } }
    @media (max-width: 700px) {
      .recherche { display: none; }
      .avatar-btn mat-icon { display: none; }
      .avatar-btn { padding: 0 6px; }
    }
  `],
})
export class AppShellComponent {
  protected readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationsService);
  private readonly router = inject(Router);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly annee = new Date().getFullYear();
  protected readonly reduit = signal(lireReduit());
  protected readonly tiroirOuvert = signal(false);
  protected readonly mobile = signal(false);
  protected readonly menuCompte = signal(false);
  protected readonly requete = signal('');
  protected readonly nonLues = signal(0);

  protected readonly groupes = computed(() => {
    const role = this.auth.role();
    return role ? construireMenu(role) : [];
  });
  protected readonly accueil = computed(() => {
    const role = this.auth.role();
    return role ? this.auth.accueilPour(role) : '/';
  });
  protected readonly espace = computed(() => {
    const role = this.auth.role();
    return role ? libelleEspace(role) : '';
  });
  protected readonly profil = computed(() => {
    const role = this.auth.role();
    return role ? libelleProfil(role) : '';
  });
  protected readonly nomComplet = computed(() => {
    const u = this.auth.user();
    return u ? `${u.prenom} ${u.nom}` : '';
  });
  /** L'assistant virtuel s'adresse aux citoyens, pas au personnel. */
  protected readonly assistantVisible = computed(() => this.auth.role() === 'CITOYEN');

  protected readonly resultats = computed<Resultat[]>(() => {
    const role = this.auth.role();
    const q = this.requete();
    if (!role || q.trim().length === 0) {
      return [];
    }
    const liste: Resultat[] = [];
    const numero = numeroDemande(q);
    const lien = numero !== null ? lienDemande(role, numero) : null;
    if (numero !== null && lien) {
      liste.push({ libelle: `Ouvrir la demande n° ${numero}`, icone: 'description', lien });
    }
    liste.push(...rechercherEntrees(this.groupes(), q).map((e: EntreeMenu): Resultat => ({ libelle: e.libelle, icone: e.icone, lien: e.lien })));
    return liste;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Largeur d'écran : en dessous de 900 px le menu devient un tiroir
    if (typeof matchMedia === 'function') {
      const requete = matchMedia('(max-width: 900px)');
      this.mobile.set(requete.matches);
      requete.addEventListener('change', (e) => { this.mobile.set(e.matches); this.tiroirOuvert.set(false); });
    }
    // Après chaque navigation : on referme le tiroir, les menus et la recherche
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => this.fermerTout(true));

    const rafraichir = (): void => {
      if (!this.auth.estConnecte()) {
        this.nonLues.set(0);
        return;
      }
      this.notifications.compteur().subscribe({ next: (c) => this.nonLues.set(c.nonLues), error: () => undefined });
    };
    effect(() => {
      this.auth.estConnecte();
      untracked(rafraichir);
    });
    const minuteur = setInterval(rafraichir, 60_000);
    destroyRef.onDestroy(() => clearInterval(minuteur));
  }

  protected basculerMenu(): void {
    if (this.mobile()) {
      this.tiroirOuvert.set(!this.tiroirOuvert());
      return;
    }
    const valeur = !this.reduit();
    this.reduit.set(valeur);
    try { localStorage.setItem(CLE_REDUIT, valeur ? '1' : '0'); } catch { /* préférence non mémorisée */ }
  }

  protected aller(lien: string): void {
    this.requete.set('');
    void this.router.navigateByUrl(lien);
  }

  protected ouvrirPremier(): void {
    const premier = this.resultats()[0];
    if (premier) {
      this.aller(premier.lien);
    }
  }

  fermerTout(apresNavigation = false): void {
    this.menuCompte.set(false);
    this.tiroirOuvert.set(false);
    this.requete.set('');
    if (!apresNavigation) {
      this.element.nativeElement.querySelector<HTMLInputElement>('.recherche input')?.blur();
    }
  }

  clicExterieur(event: Event): void {
    const cible = event.target as Node;
    const racine = this.element.nativeElement;
    if (this.menuCompte() && !racine.querySelector('.compte')?.contains(cible)) {
      this.menuCompte.set(false);
    }
    if (this.requete() !== '' && !racine.querySelector('.recherche')?.contains(cible)) {
      this.requete.set('');
    }
  }
}
