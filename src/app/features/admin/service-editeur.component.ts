import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { Categorie, ServiceMunicipal } from '../../core/models/api.models';
import { UtilisateurAdmin } from '../../core/models/admin.models';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { messageErreur } from '../../shared/form-utils';
import { ChampsEditeurComponent } from './champs-editeur.component';

/** Création ou modification d'un service, puis conception de son formulaire. */
@Component({
  selector: 'app-service-editeur',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ChampsEditeurComponent],
  template: `
    <div class="container page">
      <p class="retour"><a routerLink="/admin/services">← Retour aux services</a></p>
      <h2>{{ id ? 'Modifier le service' : 'Nouveau service' }}</h2>

      @if (chargement()) {
        <div class="spinner" role="status" aria-label="Chargement"></div>
      } @else {
        <section class="card">
          @if (erreurs().length > 0) {
            <div class="alert alert-error" role="alert"><ul>@for (m of erreurs(); track m) { <li>{{ m }}</li> }</ul></div>
          }
          <form [formGroup]="form" (submit)="enregistrer($event)" novalidate>
            <div class="field">
              <label for="s-nom">Nom de la démarche <span class="req">*</span></label>
              <input id="s-nom" class="input" formControlName="nom" maxlength="150" [class.invalide]="!!erreur('nom')" />
              @if (erreur('nom'); as e) { <p class="field-error">{{ e }}</p> }
            </div>
            <div class="field">
              <label for="s-desc">Description</label>
              <textarea id="s-desc" class="input" rows="3" maxlength="2000" formControlName="description"></textarea>
            </div>
            <div class="trois">
              <div class="field">
                <label for="s-delai">Délai légal (jours) <span class="req">*</span></label>
                <input id="s-delai" class="input" inputmode="numeric" formControlName="delaiLegal" [class.invalide]="!!erreur('delaiLegal')" />
                @if (erreur('delaiLegal'); as e) { <p class="field-error">{{ e }}</p> }
              </div>
              <div class="field">
                <label for="s-tarif">Tarif (FCFA, 0 si gratuit) <span class="req">*</span></label>
                <input id="s-tarif" class="input" inputmode="numeric" formControlName="tarif" [class.invalide]="!!erreur('tarif')" />
                @if (erreur('tarif'); as e) { <p class="field-error">{{ e }}</p> }
              </div>
              <div class="field">
                <label for="s-cat">Catégorie</label>
                <select id="s-cat" class="input" formControlName="categorieId">
                  <option value="">Sans catégorie</option>
                  @for (c of categories(); track c.id) { <option [value]="c.id">{{ c.nom }}</option> }
                </select>
              </div>
            </div>
            <div class="field">
              <label for="s-chef">Chef de service</label>
              <select id="s-chef" class="input" formControlName="chefServiceId">
                <option value="">Aucun</option>
                @for (u of chefs(); track u.id) { <option [value]="u.id">{{ u.prenom }} {{ u.nom }}</option> }
              </select>
            </div>
            <div class="actions">
              <button type="submit" class="btn btn-primary" [disabled]="enCours()">{{ id ? 'Enregistrer les modifications' : 'Créer le service' }}</button>
              <a class="btn btn-outline" routerLink="/admin/services">Annuler</a>
            </div>
          </form>
        </section>

        @if (id) {
          <section class="card formulaire">
            <app-champs-editeur [serviceId]="id" />
          </section>
        } @else {
          <p class="muted">Après la création du service, vous pourrez concevoir son formulaire (champs et pièces à fournir).</p>
        }
      }
    </div>
  `,
  styles: [`
    .page { padding-block: 20px 8px; max-width: 900px; }
    .retour { margin: 0 0 6px; }
    .trois { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0 16px; }
    @media (max-width: 720px) { .trois { grid-template-columns: 1fr; } }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .formulaire { margin-top: 24px; }
  `],
})
export class ServiceEditeurComponent {
  private readonly api = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nom: ['', [Validators.required, Validators.maxLength(150)]],
    description: [''],
    delaiLegal: ['', [Validators.required, Validators.pattern(/^\d{1,3}$/)]],
    tarif: ['0', [Validators.required, Validators.pattern(/^\d{1,9}$/)]],
    categorieId: [''],
    chefServiceId: [''],
  });
  protected readonly categories = signal<Categorie[]>([]);
  protected readonly chefs = signal<UtilisateurAdmin[]>([]);
  protected readonly chargement = signal(true);
  protected readonly enCours = signal(false);
  protected readonly erreurs = signal<string[]>([]);

  constructor() {
    forkJoin({
      categories: this.api.categories(),
      chefs: this.api.utilisateurs('', 'CHEF_SERVICE', 0, 100),
      service: this.id ? this.api.service(this.id) : of(null),
    })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ({ categories, chefs, service }) => {
          this.categories.set(categories);
          this.chefs.set(chefs.contenu);
          if (service) {
            this.remplir(service);
          }
          this.chargement.set(false);
        },
        error: (err: unknown) => {
          this.erreurs.set([lireErreur(err).message]);
          this.chargement.set(false);
        },
      });
  }

  protected erreur(nom: 'nom' | 'delaiLegal' | 'tarif'): string | null {
    const libelles = { nom: 'Le nom', delaiLegal: 'Le délai légal', tarif: 'Le tarif' };
    return messageErreur(this.form.controls[nom], libelles[nom]);
  }

  protected enregistrer(event: Event): void {
    event.preventDefault();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const requete = {
      nom: v.nom.trim(),
      description: v.description.trim() || null,
      delaiLegal: Number(v.delaiLegal),
      tarif: Number(v.tarif),
      categorieId: v.categorieId ? Number(v.categorieId) : null,
      chefServiceId: v.chefServiceId ? Number(v.chefServiceId) : null,
    };
    this.enCours.set(true);
    this.erreurs.set([]);
    const appel = this.id ? this.api.modifierService(this.id, requete) : this.api.creerService(requete);
    appel.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (s) => {
        this.enCours.set(false);
        this.toast.succes(this.id ? 'Service modifié.' : 'Service créé : concevez maintenant son formulaire.');
        if (!this.id) {
          void this.router.navigate(['/admin/services', s.id]);
        }
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        const e = lireErreur(err);
        this.erreurs.set([e.message, ...e.details]);
      },
    });
  }

  private remplir(s: ServiceMunicipal): void {
    this.form.patchValue({
      nom: s.nom,
      description: s.description ?? '',
      delaiLegal: s.delaiLegal === null ? '' : String(s.delaiLegal),
      tarif: String(s.tarif),
      categorieId: s.categorieId === null ? '' : String(s.categorieId),
      chefServiceId: s.chefServiceId === null ? '' : String(s.chefServiceId),
    });
  }
}
