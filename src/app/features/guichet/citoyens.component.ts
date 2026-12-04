import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { PageResponse } from '../../core/models/api.models';
import { CitoyenGuichet, CitoyenGuichetRequete } from '../../core/models/guichet.models';
import { AccueilService } from '../../core/services/accueil.service';
import { CitoyenCourantService } from '../../core/services/citoyen-courant.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { messageErreur } from '../../shared/form-utils';
import { PageHeroComponent } from '../../shared/page-hero.component';

/** Recherche d'un citoyen (nom ou téléphone) ou enregistrement d'un nouveau citoyen au guichet. */
@Component({
  selector: 'app-citoyens',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule, PageHeroComponent],
  template: `
    <app-page-hero titre="Citoyens" [fil]="[{ label: 'Guichet', lien: '/accueil' }, { label: 'Citoyens' }]" />
    <div class="container page">
      <div class="colonnes">
        <section class="card">
          <h2>Rechercher un citoyen</h2>
          <form class="recherche" (submit)="chercher($event)" novalidate>
            <input class="input" [formControl]="recherche" placeholder="Nom, prénom ou téléphone (3 caractères minimum)" aria-label="Rechercher un citoyen" />
            <button type="submit" class="btn btn-primary" [disabled]="recherche.invalid || chargement()">Rechercher</button>
          </form>
          @if (erreurRecherche()) { <p class="alert alert-error">{{ erreurRecherche() }}</p> }
          @if (chargement()) {
            <div class="spinner" role="status" aria-label="Chargement"></div>
          } @else if (resultat(); as r) {
            @for (c of r.contenu; track c.id) {
              <button type="button" class="citoyen" (click)="ouvrir(c)">
                <mat-icon>person</mat-icon>
                <span class="infos">
                  <strong>{{ c.prenom }} {{ c.nom }}</strong>
                  <small class="muted">{{ c.telephone ?? 'Sans téléphone' }} · {{ c.sansEmail ? 'Sans email' : c.email }}</small>
                </span>
                @if (c.creeAuGuichet) { <span class="badge badge-gris">Créé au guichet</span> }
              </button>
            } @empty {
              <p class="vide">Aucun citoyen ne correspond. Vous pouvez l'enregistrer à droite.</p>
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

        <section class="card">
          <h2>Enregistrer un nouveau citoyen</h2>
          <p class="muted">Pour un citoyen sans accès à internet, laissez l'email vide : le dossier sera suivi au guichet.</p>
          @if (erreurCreation()) { <p class="alert alert-error" role="alert">{{ erreurCreation() }}</p> }
          @if (doublon()) {
            <div class="alert alert-info">
              {{ doublon() }}
              <div class="actions-doublon">
                <button type="button" class="btn btn-outline btn-sm" (click)="creer(true)" [disabled]="enCours()">C'est une autre personne : créer quand même</button>
              </div>
            </div>
          }
          <form [formGroup]="form" (submit)="soumettre($event)" novalidate>
            <div class="deux-colonnes">
              <div class="field">
                <label for="c-prenom">Prénom <span class="req">*</span></label>
                <input id="c-prenom" class="input" formControlName="prenom" [class.invalide]="!!erreur('prenom')" />
                @if (erreur('prenom'); as e) { <p class="field-error">{{ e }}</p> }
              </div>
              <div class="field">
                <label for="c-nom">Nom <span class="req">*</span></label>
                <input id="c-nom" class="input" formControlName="nom" [class.invalide]="!!erreur('nom')" />
                @if (erreur('nom'); as e) { <p class="field-error">{{ e }}</p> }
              </div>
            </div>
            <div class="field">
              <label for="c-tel">Téléphone</label>
              <input id="c-tel" class="input" type="tel" formControlName="telephone" placeholder="77 123 45 67" />
            </div>
            <div class="field">
              <label for="c-email">Email (facultatif)</label>
              <input id="c-email" class="input" type="email" formControlName="email" placeholder="citoyen@exemple.com" [class.invalide]="!!erreur('email')" />
              @if (erreur('email'); as e) { <p class="field-error">{{ e }}</p> }
              <p class="aide">Avec un email, le citoyen reçoit un lien pour activer son compte en ligne.</p>
            </div>
            <button type="submit" class="btn btn-primary btn-block" [disabled]="enCours()">Enregistrer le citoyen</button>
          </form>
        </section>
      </div>
    </div>
  `,
  styles: [`
    .page { padding-block: 28px 8px; }
    .colonnes { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; align-items: start; }
    @media (max-width: 900px) { .colonnes { grid-template-columns: 1fr; } }
    h2 { font-size: 1.25rem; }
    .recherche { display: flex; gap: 10px; margin-bottom: 14px; }
    .citoyen { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 8px; border: 0; border-top: 1px solid var(--c-line); background: var(--c-card); font: inherit; text-align: left; cursor: pointer; }
    .citoyen:hover { background: var(--c-surface); }
    .infos { flex: 1; }
    .infos small { display: block; }
    .actions-doublon { margin-top: 10px; }
    .aide { margin: 6px 0 0; color: var(--c-muted); font-size: .88rem; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding-top: 14px; }
  `],
})
export class CitoyensComponent {
  private readonly api = inject(AccueilService);
  private readonly courant = inject(CitoyenCourantService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private sequence = 0;

  protected readonly recherche = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3)] });
  protected readonly resultat = signal<PageResponse<CitoyenGuichet> | null>(null);
  protected readonly chargement = signal(false);
  protected readonly erreurRecherche = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    prenom: ['', [Validators.required, Validators.maxLength(100)]],
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    telephone: [''],
    email: ['', [Validators.email, Validators.maxLength(150)]],
  });
  protected readonly enCours = signal(false);
  protected readonly erreurCreation = signal<string | null>(null);
  protected readonly doublon = signal<string | null>(null);

  protected erreur(nom: 'prenom' | 'nom' | 'email'): string | null {
    return messageErreur(this.form.controls[nom], nom === 'prenom' ? 'Le prénom' : nom === 'nom' ? 'Le nom' : "L'adresse email");
  }

  protected chercher(event: Event): void {
    event.preventDefault();
    if (this.recherche.valid) {
      this.charger(0);
    }
  }

  protected charger(page: number): void {
    const numero = ++this.sequence;
    this.chargement.set(true);
    this.erreurRecherche.set(null);
    this.api.rechercher(this.recherche.value.trim(), page, 10).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        if (numero === this.sequence) {
          this.resultat.set(r);
          this.chargement.set(false);
        }
      },
      error: (err: unknown) => {
        if (numero === this.sequence) {
          this.erreurRecherche.set(lireErreur(err).message);
          this.chargement.set(false);
        }
      },
    });
  }

  protected ouvrir(c: CitoyenGuichet): void {
    this.courant.definir(c);
    void this.router.navigate(['/accueil/citoyens', c.id]);
  }

  protected soumettre(event: Event): void {
    event.preventDefault();
    this.creer(false);
  }

  protected creer(confirmerDoublon: boolean): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const requete: CitoyenGuichetRequete = { prenom: v.prenom.trim(), nom: v.nom.trim() };
    if (v.telephone.trim()) { requete.telephone = v.telephone.trim(); }
    if (v.email.trim()) { requete.email = v.email.trim(); }
    if (confirmerDoublon) { requete.confirmerDoublon = true; }

    this.enCours.set(true);
    this.erreurCreation.set(null);
    this.doublon.set(null);
    this.api.creerCitoyen(requete).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (c) => {
        this.enCours.set(false);
        this.toast.succes(c.sansEmail ? 'Citoyen enregistré.' : 'Citoyen enregistré : un lien d’activation lui est envoyé par email.');
        this.ouvrir(c);
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        const e = lireErreur(err);
        // Même numéro de téléphone qu'un citoyen existant : on laisse l'agent confirmer qu'il s'agit d'une autre personne
        if (e.statut === 409 && e.message.includes('confirmerDoublon')) {
          this.doublon.set(e.message.replace(/, renvoyez la requ.te avec confirmerDoublon=true\.?/i, '.'));
        } else {
          this.erreurCreation.set([e.message, ...e.details].join(' '));
        }
      },
    });
  }
}
