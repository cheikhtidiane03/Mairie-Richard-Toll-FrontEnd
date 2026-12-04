import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { DemandeResume, NotificationInterne, StatutDemande, TableauBordCitoyen } from '../../core/models/api.models';
import { CitoyenService } from '../../core/services/citoyen.service';
import { NotificationsService } from '../../core/services/notifications.service';
import { lireErreur } from '../../core/util/api-error';
import { cheminDeLien } from '../../core/util/liens';
import { FcfaPipe } from '../../shared/fcfa.pipe';
import { GraphiqueComponent } from '../../shared/graphique.component';
import { StatutBadgeComponent } from '../../shared/statut-badge.component';
import { COULEURS_GRAPHIQUE, LIBELLES_STATUT, LISTE_STATUTS } from '../../shared/statut-demande';

/** Tableau de bord du citoyen : compteurs, ses démarches et ses notifications. */
@Component({
  selector: 'app-tableau-de-bord',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, MatIconModule, FcfaPipe, StatutBadgeComponent, GraphiqueComponent],
  template: `
    <div class="container page">
      <h1>Bonjour {{ auth.user()?.prenom }} ! 👋</h1>
      <p class="muted sous">Votre tableau de bord personnel des démarches municipales</p>

      <div class="actions">
        <a class="btn btn-primary" routerLink="/demarches"><mat-icon>add</mat-icon> Nouvelle démarche</a>
        <a class="btn btn-blue" routerLink="/aide"><mat-icon>chat_bubble_outline</mat-icon> Demande d'assistance</a>
      </div>

      @if (tableau(); as t) {
        @if (t.aPayer > 0) { <p class="alert alert-info"><mat-icon>payments</mat-icon> {{ t.aPayer }} démarche(s) en attente de paiement.</p> }
        @if (t.complementsRequis > 0) { <p class="alert alert-info"><mat-icon>upload_file</mat-icon> {{ t.complementsRequis }} démarche(s) attendent des éléments de votre part.</p> }
      }

      <div class="stats">
        <div class="stat"><span class="rond bleu"><mat-icon>apps</mat-icon></span><div><strong>{{ total() }}</strong><span>Démarches totales</span></div></div>
        <div class="stat"><span class="rond orange"><mat-icon>folder_special</mat-icon></span><div><strong>{{ enCours() }}</strong><span>Démarches en cours</span></div></div>
        <div class="stat"><span class="rond vert"><mat-icon>folder</mat-icon></span><div><strong>{{ tableau()?.validees ?? 0 }}</strong><span>Démarches validées</span></div></div>
        <div class="stat"><span class="rond jaune"><mat-icon>chat_bubble</mat-icon></span><div><strong>{{ tableau()?.messagesNonLus ?? 0 }}</strong><span>Messages non lus</span></div></div>
      </div>

      @if (repartition().libelles.length > 0) {
        <section class="card repartition">
          <h2>Répartition de mes démarches</h2>
          <app-graphique type="anneau" titre="Répartition de mes démarches par état" [libelles]="repartition().libelles" [series]="repartition().series" [hauteur]="240" />
        </section>
      }

      <div class="colonnes">
        <section class="card panneau">
          <div class="panneau-tete">
            <h2>Mes démarches</h2>
            <a class="lien" routerLink="/espace/demandes">Voir tout</a>
            <select class="input filtre" #s (change)="filtrer(s.value)" aria-label="Filtrer par état">
              <option value="">Tous les états</option>
              @for (st of statuts; track st) { <option [value]="st">{{ libelles[st] }}</option> }
            </select>
          </div>

          @if (chargementDemandes()) {
            <div class="spinner" role="status" aria-label="Chargement"></div>
          } @else if (erreur()) {
            <p class="alert alert-error">{{ erreur() }}</p>
          } @else {
            @for (d of demandes(); track d.id) {
              <a class="ligne" [routerLink]="['/espace/demandes', d.id]">
                <span class="ligne-info"><strong>{{ d.serviceNom }}</strong><small>N° {{ d.id }} · {{ d.dateCreation | date: 'dd/MM/yyyy' }}</small></span>
                <span class="ligne-droite"><span>{{ d.montant | fcfa }}</span><app-statut-badge [statut]="d.statut" /></span>
              </a>
            } @empty {
              <div class="vide-mini"><mat-icon>folder_open</mat-icon><p>Aucune démarche trouvée</p>
                <a class="btn btn-outline btn-sm" routerLink="/demarches">Commencer une démarche</a></div>
            }
            @if (totalDemandes() > demandes().length) { <p class="reste"><a routerLink="/espace/demandes">Voir toutes mes démarches ({{ totalDemandes() }})</a></p> }
          }
        </section>

        <section class="card panneau">
          <div class="panneau-tete">
            <h2>Notifications</h2>
            <span class="liens">
              @if (nonLues() > 0) { <button type="button" class="lien" (click)="toutLire()">Tout marquer comme lu</button> }
              <a class="lien" routerLink="/notifications">Voir tout</a>
            </span>
          </div>
          @for (n of notifications(); track n.id) {
            <button type="button" class="notif" [class.non-lue]="!n.lue" (click)="ouvrir(n)">
              <strong>{{ n.titre }}</strong>
              <span>{{ n.message }}</span>
              <small>{{ n.dateCreation | date: 'dd/MM/yyyy HH:mm' }}</small>
            </button>
          } @empty {
            <div class="vide-mini"><mat-icon>notifications_off</mat-icon><p>Aucune notification</p></div>
          }
        </section>
      </div>
    </div>
  `,
  styles: [`
    .page { padding-block: 36px 8px; }
    .sous { margin-bottom: 22px; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 26px; }
    .alert { display: flex; align-items: center; gap: 10px; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; margin-bottom: 28px; }
    .stat { display: flex; align-items: center; gap: 16px; padding: 18px 20px; border: 1px solid var(--c-line); border-radius: 16px; }
    .stat strong { display: block; font-size: 2rem; line-height: 1; }
    .stat span:not(.rond) { color: var(--c-muted); }
    .rond { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; }
    .rond mat-icon { width: 30px; height: 30px; font-size: 30px; }
    .rond.bleu { background: var(--c-blue-soft); color: var(--c-blue); }
    .rond.orange { background: var(--c-orange-soft); color: var(--c-orange); }
    .rond.vert { background: var(--c-mint); color: var(--c-green); }
    .repartition { margin-bottom: 28px; }
    .repartition app-graphique { display: block; max-width: 440px; margin-inline: auto; }
    .rond.jaune { background: var(--c-yellow-soft); color: var(--c-yellow-ink); }
    .liens { display: flex; align-items: center; gap: 14px; }
    a.lien { color: var(--c-accent-text); font-weight: 500; }
    .colonnes { display: grid; grid-template-columns: 2fr 1fr; gap: 24px; align-items: start; }
    @media (max-width: 960px) { .colonnes { grid-template-columns: 1fr; } }
    .panneau { padding: 0; overflow: hidden; }
    .panneau-tete { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 22px; border-bottom: 1px solid var(--c-line); }
    .panneau-tete h2 { margin: 0; font-size: 1.25rem; }
    .filtre { width: auto; min-height: 44px; padding-block: 8px; }
    .ligne { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 22px; border-bottom: 1px solid var(--c-line); color: var(--c-ink); text-decoration: none; }
    .ligne:hover { background: var(--c-surface); }
    .ligne-info small { display: block; color: var(--c-muted); }
    .ligne-droite { display: flex; align-items: center; gap: 14px; text-align: right; }
    @media (max-width: 560px) { .ligne { flex-direction: column; align-items: flex-start; } .ligne-droite { flex-wrap: wrap; } }
    .vide-mini { padding: 36px 20px; text-align: center; color: var(--c-muted); }
    .vide-mini mat-icon { width: 40px; height: 40px; font-size: 36px; }
    .reste { padding: 12px 22px; margin: 0; font-size: .95rem; font-weight: 500; }
    .lien { padding: 0; border: 0; background: none; color: var(--c-accent-text); font: inherit; font-weight: 500; cursor: pointer; }
    .notif { display: block; width: 100%; padding: 14px 22px; border: 0; border-bottom: 1px solid var(--c-line); background: var(--c-card); font: inherit; text-align: left; cursor: pointer; }
    .notif:hover { background: var(--c-surface); }
    .notif.non-lue { background: var(--c-mint); }
    .notif span { display: block; color: var(--c-ink); font-size: .95rem; }
    .notif small { color: var(--c-muted); }
  `],
})
export class TableauDeBordComponent {
  protected readonly auth = inject(AuthService);
  private readonly citoyen = inject(CitoyenService);
  private readonly notifs = inject(NotificationsService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly tableau = signal<TableauBordCitoyen | null>(null);
  /** Nombre de démarches par état, sans les états vides. */
  protected readonly repartition = computed(() => {
    const t = this.tableau();
    const valeurs: Record<StatutDemande, number> = t
      ? { BROUILLON: t.brouillons, PAIEMENT_ATTENTE: t.aPayer, EN_TRAITEMENT: t.enTraitement, COMPLEMENT_REQUIS: t.complementsRequis, VALIDEE: t.validees, REJETEE: t.rejetees }
      : { BROUILLON: 0, PAIEMENT_ATTENTE: 0, EN_TRAITEMENT: 0, COMPLEMENT_REQUIS: 0, VALIDEE: 0, REJETEE: 0 };
    const presents = LISTE_STATUTS.filter((st) => valeurs[st] > 0);
    return {
      libelles: presents.map((st) => LIBELLES_STATUT[st]),
      series: [{ nom: 'Démarches', valeurs: presents.map((st) => valeurs[st]), couleurs: presents.map((st) => COULEURS_GRAPHIQUE[st]) }],
    };
  });
  protected readonly demandes = signal<DemandeResume[]>([]);
  protected readonly totalDemandes = signal(0);
  protected readonly notifications = signal<NotificationInterne[]>([]);
  protected readonly chargementDemandes = signal(true);
  protected readonly erreur = signal<string | null>(null);
  protected readonly statut = signal<StatutDemande | null>(null);

  protected readonly statuts = LISTE_STATUTS;
  protected readonly libelles = LIBELLES_STATUT;

  protected readonly total = computed(() => {
    const t = this.tableau();
    return t ? t.brouillons + t.aPayer + t.enTraitement + t.complementsRequis + t.validees + t.rejetees : 0;
  });
  protected readonly enCours = computed(() => {
    const t = this.tableau();
    return t ? t.aPayer + t.enTraitement + t.complementsRequis : 0;
  });
  protected readonly nonLues = computed(() => this.notifications().filter((n) => !n.lue).length);

  constructor() {
    this.citoyen.tableauDeBord().pipe(takeUntilDestroyed()).subscribe({
      next: (t) => this.tableau.set(t),
      error: () => undefined,
    });
    this.notifs.liste(0, 8).pipe(takeUntilDestroyed()).subscribe({
      next: (p) => this.notifications.set(p.contenu),
      error: () => undefined,
    });
    this.chargerDemandes();
  }

  protected filtrer(valeur: string): void {
    this.statut.set(valeur ? (valeur as StatutDemande) : null);
    this.chargerDemandes();
  }

  protected ouvrir(n: NotificationInterne): void {
    if (!n.lue) {
      this.notifs.marquerLue(n.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => this.notifications.update((liste) => liste.map((x) => (x.id === n.id ? { ...x, lue: true } : x))),
        error: () => undefined,
      });
    }
    const chemin = cheminDeLien(n.lien);
    if (chemin) {
      void this.router.navigateByUrl(chemin);
    }
  }

  protected toutLire(): void {
    this.notifs.toutLire().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.notifications.update((liste) => liste.map((x) => ({ ...x, lue: true }))),
      error: () => undefined,
    });
  }

  private chargerDemandes(): void {
    this.chargementDemandes.set(true);
    this.erreur.set(null);
    this.citoyen.demandes(this.statut(), 0, 10).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (p) => {
        this.demandes.set(p.contenu);
        this.totalDemandes.set(p.totalElements);
        this.chargementDemandes.set(false);
      },
      error: (err: unknown) => {
        this.erreur.set(lireErreur(err).message);
        this.chargementDemandes.set(false);
      },
    });
  }
}
