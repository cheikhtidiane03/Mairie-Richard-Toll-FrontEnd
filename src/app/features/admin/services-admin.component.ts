import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Categorie, PageResponse, ServiceMunicipal } from '../../core/models/api.models';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';

/** Liste des services municipaux : recherche, filtres, activation, accès à l'édition. */
@Component({
  selector: 'app-services-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ReactiveFormsModule, MatIconModule, FcfaPipe],
  template: `
    <div class="container page">
      <div class="entete">
        <h2>Services municipaux</h2>
        <a class="btn btn-primary" routerLink="/admin/services/nouveau"><mat-icon>add</mat-icon> Nouveau service</a>
      </div>

      <form class="filtres" (submit)="chercher($event)">
        <input class="input" [formControl]="recherche" placeholder="Rechercher un service" aria-label="Rechercher un service" />
        <select class="input" #c (change)="categorie.set(c.value ? +c.value : null); charger(0)" aria-label="Catégorie">
          <option value="">Toutes les catégories</option>
          @for (cat of categories(); track cat.id) { <option [value]="cat.id">{{ cat.nom }}</option> }
        </select>
        <select class="input" #a (change)="actif.set(a.value === '' ? null : a.value === 'oui'); charger(0)" aria-label="État">
          <option value="">Actifs et inactifs</option>
          <option value="oui">Actifs</option>
          <option value="non">Inactifs</option>
        </select>
        <button type="submit" class="btn btn-outline">Rechercher</button>
      </form>

      <section class="card liste" aria-live="polite">
        @if (chargement()) {
          <div class="spinner" role="status" aria-label="Chargement"></div>
        } @else if (erreur()) {
          <p class="alert alert-error">{{ erreur() }}</p>
        } @else if (resultat(); as r) {
          @for (s of r.contenu; track s.id) {
            <div class="service">
              <span class="infos">
                <strong>{{ s.nom }}</strong>
                <small class="muted">{{ s.categorie ?? 'Sans catégorie' }} · {{ s.tarif | fcfa }}@if (s.delaiLegal) { · {{ s.delaiLegal }} jour(s) }@if (s.chefServiceNom) { · chef : {{ s.chefServiceNom }} }</small>
              </span>
              <span class="badge" [class]="s.actif ? 'badge-vert' : 'badge-gris'">{{ s.actif ? 'Actif' : 'Inactif' }}</span>
              <span class="actions">
                <a class="btn btn-outline btn-sm" [routerLink]="['/admin/services', s.id]">Modifier</a>
                <button type="button" class="btn btn-outline btn-sm" (click)="basculer(s)">{{ s.actif ? 'Désactiver' : 'Activer' }}</button>
              </span>
            </div>
          } @empty {
            <p class="vide">Aucun service ne correspond.</p>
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
    .page { padding-block: 24px 8px; }
    .entete { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
    .entete h2 { margin: 0; }
    .filtres { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }
    .filtres .input { flex: 1; min-width: 190px; width: auto; }
    .liste { padding: 0; overflow: hidden; }
    .service { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 14px 20px; border-top: 1px solid var(--c-line); }
    .service:first-child { border-top: 0; }
    .infos { flex: 1; min-width: 220px; }
    .infos small { display: block; }
    .actions { display: flex; gap: 8px; }
    .vide { margin: 20px; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 16px; border-top: 1px solid var(--c-line); }
  `],
})
export class ServicesAdminComponent {
  private readonly api = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private sequence = 0;

  protected readonly recherche = new FormControl('', { nonNullable: true });
  protected readonly categorie = signal<number | null>(null);
  protected readonly actif = signal<boolean | null>(null);
  protected readonly categories = signal<Categorie[]>([]);
  protected readonly resultat = signal<PageResponse<ServiceMunicipal> | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);

  constructor() {
    this.api.categories().pipe(takeUntilDestroyed()).subscribe({ next: (c) => this.categories.set(c), error: () => undefined });
    this.charger(0);
  }

  protected chercher(event: Event): void {
    event.preventDefault();
    this.charger(0);
  }

  protected charger(page: number): void {
    const numero = ++this.sequence;
    this.chargement.set(true);
    this.erreur.set(null);
    this.api.services(this.recherche.value, this.categorie(), this.actif(), page, 15).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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

  protected basculer(s: ServiceMunicipal): void {
    this.api.basculerService(s.id, !s.actif).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (maj) => {
        this.toast.succes(maj.actif ? 'Service activé : il apparaît dans le catalogue.' : 'Service désactivé : il n’apparaît plus dans le catalogue.');
        this.resultat.update((r) => (r ? { ...r, contenu: r.contenu.map((x) => (x.id === maj.id ? maj : x)) } : r));
      },
      error: (err: unknown) => this.toast.erreur(lireErreur(err).message),
    });
  }
}
