import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { NotificationInterne, PageResponse } from '../../core/models/api.models';
import { NotificationsService } from '../../core/services/notifications.service';
import { lireErreur } from '../../core/util/api-error';
import { cheminDeLien } from '../../core/util/liens';
import { PageHeroComponent } from '../../shared/page-hero.component';

/** Liste complète des notifications de l'utilisateur connecté (tous profils). */
@Component({
  selector: 'app-notifications-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, MatIconModule, PageHeroComponent],
  template: `
    <app-page-hero titre="Notifications" [fil]="[{ label: 'Notifications' }]" />
    <div class="container page">
      <div class="barre">
        <label class="bascule"><input type="checkbox" [checked]="nonLuesSeulement()" (change)="basculer()" /> Non lues seulement</label>
        <button type="button" class="btn btn-outline btn-sm" (click)="toutLire()">Tout marquer comme lu</button>
      </div>

      <section class="card liste" aria-live="polite">
        @if (chargement()) {
          <div class="spinner" role="status" aria-label="Chargement"></div>
        } @else if (erreur()) {
          <p class="alert alert-error">{{ erreur() }}</p>
        } @else if (resultat(); as r) {
          @for (n of r.contenu; track n.id) {
            <button type="button" class="notif" [class.non-lue]="!n.lue" (click)="ouvrir(n)">
              <strong>{{ n.titre }}</strong>
              <span>{{ n.message }}</span>
              <small>{{ n.dateCreation | date: 'dd/MM/yyyy HH:mm' }}</small>
            </button>
          } @empty {
            <div class="vide-mini"><mat-icon>notifications_off</mat-icon><p>Aucune notification</p></div>
          }
          @if (r.totalPages > 1) {
            <nav class="pagination" aria-label="Pagination">
              <button type="button" class="btn btn-outline btn-sm" [disabled]="r.premiere" (click)="charger(r.page - 1)">Précédent</button>
              <span>Page {{ r.page + 1 }} sur {{ r.totalPages }}</span>
              <button type="button" class="btn btn-outline btn-sm" [disabled]="r.derniere" (click)="charger(r.page + 1)">Suivant</button>
            </nav>
          }
        }
      </section>
    </div>
  `,
  styles: [`
    .page { max-width: 860px; padding-block: 28px 8px; }
    .barre { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
    .bascule { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
    .bascule input { width: 20px; height: 20px; accent-color: var(--c-green); }
    .liste { padding: 0; overflow: hidden; }
    .notif { display: block; width: 100%; padding: 14px 22px; border: 0; border-bottom: 1px solid var(--c-line); background: var(--c-card); font: inherit; text-align: left; cursor: pointer; }
    .notif:hover { background: var(--c-surface); }
    .notif.non-lue { background: var(--c-mint); }
    .notif span { display: block; color: var(--c-ink); }
    .notif small { color: var(--c-muted); }
    .vide-mini { padding: 40px 20px; text-align: center; color: var(--c-muted); }
    .vide-mini mat-icon { width: 40px; height: 40px; font-size: 36px; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 16px; }
  `],
})
export class NotificationsPageComponent {
  private readonly api = inject(NotificationsService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private sequence = 0;

  protected readonly resultat = signal<PageResponse<NotificationInterne> | null>(null);
  protected readonly nonLuesSeulement = signal(false);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);

  constructor() {
    this.charger(0);
  }

  protected basculer(): void {
    this.nonLuesSeulement.update((v) => !v);
    this.charger(0);
  }

  protected charger(page: number): void {
    const numero = ++this.sequence;
    this.chargement.set(true);
    this.erreur.set(null);
    this.api.liste(page, 20, this.nonLuesSeulement()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        if (numero === this.sequence) {
          this.resultat.set(r);
          this.chargement.set(false);
        }
      },
      error: (err: unknown) => {
        if (numero === this.sequence) {
          this.erreur.set(lireErreur(err).message);
          this.chargement.set(false);
        }
      },
    });
  }

  protected ouvrir(n: NotificationInterne): void {
    if (!n.lue) {
      this.api.marquerLue(n.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => this.resultat.update((r) => (r ? { ...r, contenu: r.contenu.map((x) => (x.id === n.id ? { ...x, lue: true } : x)) } : r)),
        error: () => undefined,
      });
    }
    const chemin = cheminDeLien(n.lien);
    if (chemin) {
      void this.router.navigateByUrl(chemin);
    }
  }

  protected toutLire(): void {
    this.api.toutLire().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.charger(0),
      error: (err: unknown) => this.erreur.set(lireErreur(err).message),
    });
  }
}
