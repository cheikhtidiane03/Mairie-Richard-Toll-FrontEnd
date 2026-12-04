import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { Categorie, PageResponse, ServiceMunicipal } from '../../core/models/api.models';
import { CatalogueService } from '../../core/services/catalogue.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';
import { MaillonFil, PageHeroComponent } from '../../shared/page-hero.component';

@Component({
  selector: 'app-demarches',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeroComponent, FcfaPipe],
  template: `
    <app-page-hero titre="Comprendre ma démarche" [fil]="fil" />
    <div class="container corps">
      <form class="barre" (submit)="chercher($event, q.value)" role="search">
        <input #q type="search" name="q" [value]="recherche()" autocomplete="off" aria-label="Rechercher une démarche"
               placeholder="Rechercher une démarche (ex : acte de naissance, certificat)" />
        <button type="submit" class="btn btn-primary btn-sm">Rechercher</button>
      </form>

      <div class="grille">
        <aside class="categories card">
          <h2>Catégories</h2>
          <button type="button" class="cat" [class.actif]="categorieId() === null" (click)="choisirCategorie(null)">Toutes les catégories</button>
          @for (c of categories(); track c.id) {
            <button type="button" class="cat" [class.actif]="categorieId() === c.id" (click)="choisirCategorie(c.id)">{{ c.nom }}</button>
          }
        </aside>

        <section class="liste card" aria-live="polite">
          @if (chargement()) {
            <div class="spinner" role="status" aria-label="Chargement"></div>
          } @else if (erreur()) {
            <p class="alert alert-error">{{ erreur() }}</p>
          } @else if (resultat(); as r) {
            <p class="compte">{{ r.totalElements }} démarche(s)@if (recherche()) { pour « {{ recherche() }} » }</p>
            @for (s of r.contenu; track s.id) {
              <article class="resultat">
                <a class="titre" [routerLink]="['/demarches', s.id]">{{ s.nom }}</a>
                @if (s.description) { <p class="description">{{ s.description }}</p> }
                <p class="infos">
                  @if (s.categorie) { <span class="badge badge-gris">{{ s.categorie }}</span> }
                  <span class="badge badge-vert">{{ s.tarif | fcfa }}</span>
                  @if (s.delaiLegal) { <span class="badge badge-bleu">{{ s.delaiLegal }} jour(s)</span> }
                </p>
              </article>
            } @empty {
              <p class="vide">Aucune démarche ne correspond à votre recherche.</p>
            }
            @if (r.totalPages > 1) {
              <nav class="pagination" aria-label="Pagination">
                <button type="button" class="btn btn-outline btn-sm" [disabled]="r.premiere" (click)="aller(r.page - 1)">Précédent</button>
                <span>Page {{ r.page + 1 }} sur {{ r.totalPages }}</span>
                <button type="button" class="btn btn-outline btn-sm" [disabled]="r.derniere" (click)="aller(r.page + 1)">Suivant</button>
              </nav>
            }
          }
        </section>
      </div>
    </div>
  `,
  styles: [`
    .corps { padding-block: 32px 24px; }
    .barre { display: flex; gap: 8px; max-width: 760px; margin: 0 0 28px auto; padding: 6px; border: 1px solid var(--c-ink); border-radius: 999px; }
    .barre input { flex: 1; min-width: 0; padding: 0 18px; border: 0; background: transparent; font: inherit; }
    .barre input:focus { outline: none; }
    .barre .btn { border-radius: 999px; }
    .grille { display: grid; grid-template-columns: 300px 1fr; gap: 28px; align-items: start; }
    .categories { padding: 20px; background: var(--c-surface); border-color: var(--c-line); }
    .categories h2 { margin-bottom: 12px; font-size: 1.35rem; }
    .cat { display: block; width: 100%; padding: 12px 14px; border: 0; border-radius: 10px; background: transparent; font: inherit; text-align: left; cursor: pointer; }
    .cat:hover { background: var(--c-surface); }
    .cat.actif { background: var(--c-mint-strong); color: var(--c-accent-ink); font-weight: 600; }
    .compte { margin-bottom: 8px; color: var(--c-muted); }
    .resultat { padding: 18px 0; border-bottom: 1px solid var(--c-line); }
    .resultat:last-of-type { border-bottom: 0; }
    .titre { display: inline-block; margin-bottom: 6px; color: var(--c-ink); font-size: 1.3rem; font-weight: 600; text-decoration: underline; }
    .titre:hover { color: var(--c-green); }
    .description { margin: 0 0 10px; color: var(--c-ink); }
    .infos { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; margin-top: 22px; }
    @media (max-width: 860px) {
      .grille { grid-template-columns: 1fr; }
      .categories { display: flex; flex-wrap: wrap; gap: 6px; }
      .categories h2 { width: 100%; }
      .cat { width: auto; padding: 8px 14px; border: 1px solid var(--c-line); border-radius: 999px; background: var(--c-card); }
      .barre { margin-left: 0; }
    }
  `],
})
export class DemarchesComponent {
  private readonly catalogue = inject(CatalogueService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly fil: MaillonFil[] = [{ label: 'Les démarches' }];
  protected readonly categories = signal<Categorie[]>([]);
  protected readonly resultat = signal<PageResponse<ServiceMunicipal> | null>(null);
  protected readonly recherche = signal('');
  protected readonly categorieId = signal<number | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);

  constructor() {
    this.catalogue.categories().pipe(takeUntilDestroyed()).subscribe({
      next: (c) => this.categories.set(c),
      error: () => undefined,
    });

    // L'adresse de la page (recherche, catégorie, page) est la source de vérité : retour arrière et liens partagés fonctionnent
    this.route.queryParamMap
      .pipe(
        tap((p) => {
          const cat = p.get('categorieId');
          this.recherche.set(p.get('recherche') ?? '');
          this.categorieId.set(cat !== null && /^\d+$/.test(cat) ? Number(cat) : null);
          this.chargement.set(true);
          this.erreur.set(null);
        }),
        switchMap((p) =>
          this.catalogue
            .services({
              recherche: p.get('recherche') ?? undefined,
              categorieId: this.categorieId(),
              page: Math.max(0, Number(p.get('page') ?? 0) || 0),
              taille: 10,
            })
            .pipe(
              catchError((err: unknown) => {
                this.erreur.set(lireErreur(err).message);
                return of(null);
              }),
            ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((r) => {
        this.resultat.set(r);
        this.chargement.set(false);
      });
  }

  protected chercher(event: Event, terme: string): void {
    event.preventDefault();
    this.naviguer({ recherche: terme.trim() || null, page: null });
  }

  protected choisirCategorie(id: number | null): void {
    this.naviguer({ categorieId: id, page: null });
  }

  protected aller(page: number): void {
    this.naviguer({ page: page > 0 ? page : null });
  }

  private naviguer(changements: { recherche?: string | null; categorieId?: number | null; page?: number | null }): void {
    const queryParams = {
      recherche: this.recherche() || null,
      categorieId: this.categorieId(),
      page: null as number | null,
      ...changements,
    };
    void this.router.navigate([], { relativeTo: this.route, queryParams });
  }
}
