import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Article, PassageTeste } from '../../core/models/admin.models';
import { PageResponse } from '../../core/models/api.models';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';

/** Base de connaissances de l'assistant virtuel : articles, activation, et test d'une question. */
@Component({
  selector: 'app-assistant-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <div class="container page">
      <div class="entete">
        <h2>Base de connaissances de l'assistant</h2>
        <button type="button" class="btn btn-primary" (click)="nouveau()" [disabled]="edition() !== null">Nouvel article</button>
      </div>
      <p class="muted">L'assistant répond à partir de ces articles. Une question trouve les articles dont le titre, le contenu ou les mots-clés ressemblent à ses termes.</p>

      @if (edition() !== null) {
        <section class="card saisie">
          <h3>{{ edition() === 'nouveau' ? 'Nouvel article' : 'Modifier l’article' }}</h3>
          @if (erreurSaisie()) { <p class="alert alert-error" role="alert">{{ erreurSaisie() }}</p> }
          <form [formGroup]="form" (submit)="enregistrer($event)" novalidate>
            <div class="field">
              <label for="a-titre">Titre <span class="req">*</span></label>
              <input id="a-titre" class="input" formControlName="titre" maxlength="150" />
            </div>
            <div class="field">
              <label for="a-contenu">Contenu (la réponse donnée au citoyen) <span class="req">*</span></label>
              <textarea id="a-contenu" class="input" rows="6" formControlName="contenu"></textarea>
            </div>
            <div class="field">
              <label for="a-mots">Mots-clés (séparés par des virgules)</label>
              <input id="a-mots" class="input" formControlName="motsCles" placeholder="acte de naissance, extrait, état civil" />
            </div>
            <label class="case"><input type="checkbox" formControlName="actif" /> Article actif (utilisé par l'assistant)</label>
            <div class="actions">
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || enCours()">Enregistrer</button>
              <button type="button" class="btn btn-outline" (click)="edition.set(null)">Annuler</button>
            </div>
          </form>
        </section>
      }

      <section class="card test">
        <h3>Tester une question</h3>
        <form class="ligne" (submit)="tester($event)" novalidate>
          <input class="input" [formControl]="question" maxlength="500" placeholder="Ex : comment obtenir un acte de naissance ?" aria-label="Question à tester" />
          <button type="submit" class="btn btn-outline" [disabled]="question.invalid || testEnCours()">Tester</button>
        </form>
        @if (resultatsTest(); as passages) {
          @for (p of passages; track p.titre) {
            <div class="passage"><span><strong>{{ p.titre }}</strong> <small class="muted">({{ p.type }})</small></span><span class="badge badge-vert">score {{ p.score }}</span></div>
          } @empty {
            <p class="muted">Aucun article ne correspond : l'assistant proposerait de contacter la mairie.</p>
          }
        }
      </section>

      <div class="filtre">
        <select class="input" #f (change)="actif.set(f.value === '' ? null : f.value === 'oui'); charger(0)" aria-label="État">
          <option value="">Articles actifs et inactifs</option>
          <option value="oui">Actifs</option>
          <option value="non">Inactifs</option>
        </select>
      </div>

      <section class="card liste" aria-live="polite">
        @if (chargement()) {
          <div class="spinner" role="status" aria-label="Chargement"></div>
        } @else if (erreur()) {
          <p class="alert alert-error">{{ erreur() }}</p>
        } @else if (resultat(); as r) {
          @for (a of r.contenu; track a.id) {
            <div class="article">
              <span class="infos">
                <strong>{{ a.titre }}</strong>
                <small class="muted">{{ extrait(a.contenu) }}</small>
                <small class="muted">@if (a.motsCles) { Mots-clés : {{ a.motsCles }} · } modifié le {{ a.dateModification | date: 'dd/MM/yyyy' }}</small>
              </span>
              <span class="badge" [class]="a.actif ? 'badge-vert' : 'badge-gris'">{{ a.actif ? 'Actif' : 'Inactif' }}</span>
              @if (suppression() === a.id) {
                <span class="confirmation">Supprimer ?
                  <button type="button" class="btn btn-primary btn-sm" (click)="supprimer(a)" [disabled]="enCours()">Oui</button>
                  <button type="button" class="btn btn-outline btn-sm" (click)="suppression.set(null)">Non</button></span>
              } @else {
                <span class="actions">
                  <button type="button" class="btn btn-outline btn-sm" (click)="modifier(a)" [disabled]="edition() !== null">Modifier</button>
                  <button type="button" class="btn btn-outline btn-sm" (click)="basculer(a)">{{ a.actif ? 'Désactiver' : 'Activer' }}</button>
                  <button type="button" class="btn btn-outline btn-sm rouge" (click)="suppression.set(a.id)">Supprimer</button>
                </span>
              }
            </div>
          } @empty {
            <p class="vide">Aucun article.</p>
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
    .page { padding-block: 24px 8px; max-width: 960px; }
    .entete { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    .entete h2 { margin: 0; }
    h3 { font-size: 1.15rem; }
    .saisie, .test { margin-bottom: 20px; }
    .case { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; cursor: pointer; }
    .case input { width: 18px; height: 18px; accent-color: var(--c-green); }
    .actions, .ligne { display: flex; flex-wrap: wrap; gap: 8px; }
    .ligne .input { flex: 1; min-width: 220px; }
    .passage { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; border-top: 1px solid var(--c-line); margin-top: 8px; }
    .filtre { margin-bottom: 14px; }
    .filtre .input { width: auto; min-width: 240px; }
    .liste { padding: 0; overflow: hidden; }
    .article { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 14px 20px; border-top: 1px solid var(--c-line); }
    .article:first-child { border-top: 0; }
    .infos { flex: 1; min-width: 240px; }
    .infos small { display: block; }
    .confirmation { display: flex; align-items: center; gap: 8px; }
    .btn-outline.rouge { color: var(--c-red); border-color: var(--c-red); }
    .vide { margin: 20px; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 16px; border-top: 1px solid var(--c-line); }
  `],
})
export class AssistantAdminComponent {
  private readonly api = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private sequence = 0;

  protected readonly actif = signal<boolean | null>(null);
  protected readonly resultat = signal<PageResponse<Article> | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);
  protected readonly enCours = signal(false);
  protected readonly edition = signal<number | 'nouveau' | null>(null);
  protected readonly suppression = signal<number | null>(null);
  protected readonly erreurSaisie = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    titre: ['', [Validators.required, Validators.maxLength(150)]],
    contenu: ['', [Validators.required]],
    motsCles: [''],
    actif: [true],
  });

  protected readonly question = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3)] });
  protected readonly resultatsTest = signal<PassageTeste[] | null>(null);
  protected readonly testEnCours = signal(false);

  constructor() {
    this.charger(0);
  }

  protected extrait(contenu: string): string {
    return contenu.length > 160 ? contenu.slice(0, 160) + '…' : contenu;
  }

  protected nouveau(): void {
    this.erreurSaisie.set(null);
    this.form.reset({ titre: '', contenu: '', motsCles: '', actif: true });
    this.edition.set('nouveau');
  }

  protected modifier(a: Article): void {
    this.erreurSaisie.set(null);
    this.form.setValue({ titre: a.titre, contenu: a.contenu, motsCles: a.motsCles ?? '', actif: a.actif });
    this.edition.set(a.id);
  }

  protected enregistrer(event: Event): void {
    event.preventDefault();
    if (this.form.invalid || this.enCours()) {
      return;
    }
    const v = this.form.getRawValue();
    const requete = { titre: v.titre.trim(), contenu: v.contenu.trim(), motsCles: v.motsCles.trim() || null, actif: v.actif };
    const edition = this.edition();
    this.enCours.set(true);
    this.erreurSaisie.set(null);
    const appel = typeof edition === 'number' ? this.api.modifierArticle(edition, requete) : this.api.creerArticle(requete);
    appel.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.enCours.set(false);
        this.edition.set(null);
        this.toast.succes('Article enregistré.');
        this.charger(0);
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        const e = lireErreur(err);
        this.erreurSaisie.set([e.message, ...e.details].join(' '));
      },
    });
  }

  protected basculer(a: Article): void {
    this.api.basculerArticle(a.id, !a.actif).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (maj) => this.resultat.update((r) => (r ? { ...r, contenu: r.contenu.map((x) => (x.id === maj.id ? maj : x)) } : r)),
      error: (err: unknown) => this.toast.erreur(lireErreur(err).message),
    });
  }

  protected supprimer(a: Article): void {
    this.enCours.set(true);
    this.api.supprimerArticle(a.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.enCours.set(false);
        this.suppression.set(null);
        this.toast.succes('Article supprimé.');
        this.charger(0);
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.suppression.set(null);
        this.toast.erreur(lireErreur(err).message);
      },
    });
  }

  protected tester(event: Event): void {
    event.preventDefault();
    if (this.question.invalid) {
      return;
    }
    this.testEnCours.set(true);
    this.api.tester(this.question.value.trim()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (p) => {
        this.testEnCours.set(false);
        this.resultatsTest.set(p);
      },
      error: (err: unknown) => {
        this.testEnCours.set(false);
        this.toast.erreur(lireErreur(err).message);
      },
    });
  }

  protected charger(page: number): void {
    const numero = ++this.sequence;
    this.chargement.set(true);
    this.erreur.set(null);
    this.api.articles(this.actif(), page, 15).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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
}
