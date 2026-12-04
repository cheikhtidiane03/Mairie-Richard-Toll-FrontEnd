import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { Categorie } from '../../core/models/api.models';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';

/** Catégories de services : création, renommage, ordre d'affichage, suppression. */
@Component({
  selector: 'app-categories-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <div class="container page">
      <h2>Catégories de services</h2>
      <p class="muted">Les catégories regroupent les démarches dans le catalogue et définissent le périmètre des agents et des chefs de service.</p>
      @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }

      <section class="card nouvelle">
        <h3>Nouvelle catégorie</h3>
        <form class="ligne" (submit)="creer($event)" novalidate>
          <input class="input" [formControl]="nom" maxlength="100" placeholder="Nom de la catégorie" aria-label="Nom de la catégorie" />
          <input class="input ordre" [formControl]="ordre" inputmode="numeric" placeholder="Ordre" aria-label="Ordre d'affichage" />
          <button type="submit" class="btn btn-primary" [disabled]="nom.invalid || enCours()">Ajouter</button>
        </form>
      </section>

      <section class="card liste">
        @if (chargement()) {
          <div class="spinner" role="status" aria-label="Chargement"></div>
        } @else {
          @for (c of categories(); track c.id) {
            <div class="categorie">
              @if (edition() === c.id) {
                <form class="ligne" (submit)="enregistrer($event, c.id)" novalidate>
                  <input class="input" [formControl]="nom" maxlength="100" aria-label="Nom" />
                  <input class="input ordre" [formControl]="ordre" inputmode="numeric" aria-label="Ordre" />
                  <button type="submit" class="btn btn-primary btn-sm" [disabled]="nom.invalid || enCours()">Enregistrer</button>
                  <button type="button" class="btn btn-outline btn-sm" (click)="annuler()">Annuler</button>
                </form>
              } @else {
                <span class="nom"><strong>{{ c.nom }}</strong> <small class="muted">ordre {{ c.ordre }}</small></span>
                @if (suppression() === c.id) {
                  <span class="confirmation">Supprimer cette catégorie ?
                    <button type="button" class="btn btn-primary btn-sm" (click)="supprimer(c.id)" [disabled]="enCours()">Oui</button>
                    <button type="button" class="btn btn-outline btn-sm" (click)="suppression.set(null)">Non</button></span>
                } @else {
                  <span class="actions">
                    <button type="button" class="btn btn-outline btn-sm" (click)="modifier(c)">Modifier</button>
                    <button type="button" class="btn btn-outline btn-sm rouge" (click)="suppression.set(c.id)">Supprimer</button>
                  </span>
                }
              }
            </div>
          } @empty {
            <p class="vide">Aucune catégorie pour l'instant.</p>
          }
        }
      </section>
    </div>
  `,
  styles: [`
    .page { padding-block: 24px 8px; max-width: 860px; }
    h3 { font-size: 1.15rem; }
    .nouvelle { margin-bottom: 20px; }
    .ligne { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .ligne .input { flex: 1; min-width: 180px; }
    .ligne .ordre { flex: 0 0 110px; min-width: 90px; }
    .liste { padding: 0; }
    .categorie { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 20px; border-top: 1px solid var(--c-line); }
    .categorie:first-child { border-top: 0; }
    .nom small { margin-left: 8px; }
    .actions { display: flex; gap: 8px; }
    .confirmation { display: flex; align-items: center; gap: 8px; }
    .btn-outline.rouge { color: var(--c-red); border-color: var(--c-red); }
    .vide { margin: 20px; }
  `],
})
export class CategoriesAdminComponent {
  private readonly api = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly categories = signal<Categorie[]>([]);
  protected readonly chargement = signal(true);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly edition = signal<number | null>(null);
  protected readonly suppression = signal<number | null>(null);
  protected readonly nom = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] });
  protected readonly ordre = new FormControl('', { nonNullable: true, validators: [Validators.pattern(/^\d{0,4}$/)] });

  constructor() {
    this.charger();
  }

  protected modifier(c: Categorie): void {
    this.edition.set(c.id);
    this.nom.setValue(c.nom);
    this.ordre.setValue(String(c.ordre));
  }

  protected annuler(): void {
    this.edition.set(null);
    this.nom.reset('');
    this.ordre.reset('');
  }

  protected creer(event: Event): void {
    event.preventDefault();
    if (this.nom.invalid) { return; }
    this.executer(this.api.creerCategorie(this.requete()), 'Catégorie créée.');
  }

  protected enregistrer(event: Event, id: number): void {
    event.preventDefault();
    if (this.nom.invalid) { return; }
    this.executer(this.api.modifierCategorie(id, this.requete()), 'Catégorie modifiée.');
  }

  protected supprimer(id: number): void {
    this.executer(this.api.supprimerCategorie(id), 'Catégorie supprimée.');
  }

  private requete(): { nom: string; ordre: number | null } {
    return { nom: this.nom.value.trim(), ordre: this.ordre.value.trim() === '' ? null : Number(this.ordre.value) };
  }

  private executer(appel: Observable<unknown>, message: string): void {
    this.enCours.set(true);
    this.erreur.set(null);
    appel.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.enCours.set(false);
        this.toast.succes(message);
        this.edition.set(null);
        this.suppression.set(null);
        this.nom.reset('');
        this.ordre.reset('');
        this.charger();
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.suppression.set(null);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }

  private charger(): void {
    this.api.categories().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (c) => {
        this.categories.set(c);
        this.chargement.set(false);
      },
      error: (err: unknown) => {
        this.erreur.set(lireErreur(err).message);
        this.chargement.set(false);
      },
    });
  }
}
