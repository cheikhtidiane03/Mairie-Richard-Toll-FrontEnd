import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/models/api.models';
import { Profil } from '../../core/models/demande.models';
import { ProfilService } from '../../core/services/profil.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { correspondance, messageErreur, motDePasseValide } from '../../shared/form-utils';
import { PageHeroComponent } from '../../shared/page-hero.component';
import { PasswordStrengthComponent } from '../../shared/password-strength.component';

const LIBELLES_ROLE: Record<Role, string> = {
  CITOYEN: 'Citoyen',
  AGENT: 'Agent',
  CHEF_SERVICE: 'Chef de service',
  AGENT_ACCUEIL: "Agent d'accueil",
  ADMINISTRATEUR: 'Administrateur',
};

/** Paramètres du compte (tous profils) : informations personnelles et sécurité. */
@Component({
  selector: 'app-profil',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule, PageHeroComponent, PasswordStrengthComponent],
  template: `
    <app-page-hero titre="Paramètres du profil" [fil]="[{ label: 'Paramètres du profil' }]" />
    <div class="container page">
      <div class="card">
        <div class="pills" role="tablist">
          <button type="button" role="tab" [class.actif]="onglet() === 'profil'" (click)="onglet.set('profil')">Mon profil</button>
          <button type="button" role="tab" [class.actif]="onglet() === 'securite'" (click)="onglet.set('securite')">Sécurité</button>
        </div>

        @if (onglet() === 'profil') {
          @if (chargement()) {
            <div class="spinner" role="status" aria-label="Chargement"></div>
          } @else {
            <div class="identite">
              <span class="avatar">{{ auth.initiales() }}</span>
              <div><strong>{{ auth.user()?.prenom }} {{ auth.user()?.nom }}</strong><small class="muted">{{ libelleRole() }}</small></div>
            </div>
            @if (erreurProfil()) { <p class="alert alert-error" role="alert">{{ erreurProfil() }}</p> }
            <form [formGroup]="formProfil" (submit)="enregistrerProfil($event)" novalidate>
              <div class="deux-colonnes">
                <div class="field">
                  <label for="prenom">Prénom <span class="req">*</span></label>
                  <input id="prenom" class="input" formControlName="prenom" autocomplete="given-name" [class.invalide]="!!erreurP('prenom')" />
                  @if (erreurP('prenom'); as e) { <p class="field-error">{{ e }}</p> }
                </div>
                <div class="field">
                  <label for="nom">Nom <span class="req">*</span></label>
                  <input id="nom" class="input" formControlName="nom" autocomplete="family-name" [class.invalide]="!!erreurP('nom')" />
                  @if (erreurP('nom'); as e) { <p class="field-error">{{ e }}</p> }
                </div>
              </div>
              <div class="field">
                <label for="email">Adresse email</label>
                <input id="email" class="input" [value]="profil()?.email ?? ''" disabled />
                <p class="aide">L'adresse email ne peut pas être modifiée.</p>
              </div>
              <div class="field">
                <label for="telephone">Numéro de téléphone</label>
                <input id="telephone" class="input" type="tel" formControlName="telephone" autocomplete="tel" placeholder="+221 77 123 45 67" [class.invalide]="!!erreurP('telephone')" />
                @if (erreurP('telephone'); as e) { <p class="field-error">{{ e }}</p> }
                <p class="aide">Facultatif. Laissez vide pour retirer votre numéro.</p>
              </div>
              <button class="btn btn-primary" type="submit" [disabled]="enCours()">Enregistrer</button>
            </form>
          }
        } @else {
          <h3 class="titre-secu">Changer de mot de passe</h3>
          <p class="muted">Pour votre sécurité, vous serez déconnecté de tous vos appareils après le changement.</p>
          @if (erreurMdp()) { <p class="alert alert-error" role="alert">{{ erreurMdp() }}</p> }
          <form [formGroup]="formMdp" (submit)="changerMotDePasse($event)" novalidate>
            <div class="field">
              <label for="actuel">Mot de passe actuel <span class="req">*</span></label>
              <input id="actuel" class="input" type="password" formControlName="actuel" autocomplete="current-password" />
            </div>
            <div class="field">
              <label for="nouveau">Nouveau mot de passe <span class="req">*</span></label>
              <div class="input-group">
                <input id="nouveau" class="input" [type]="voir() ? 'text' : 'password'" formControlName="nouveau" autocomplete="new-password" />
                <button type="button" class="oeil" (click)="voir.set(!voir())" [attr.aria-label]="voir() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'">
                  <mat-icon>{{ voir() ? 'visibility_off' : 'visibility' }}</mat-icon>
                </button>
              </div>
            </div>
            <app-password-strength [valeur]="nouveau()" />
            <div class="field">
              <label for="confirmation">Confirmer le nouveau mot de passe <span class="req">*</span></label>
              <input id="confirmation" class="input" [type]="voir() ? 'text' : 'password'" formControlName="confirmation" autocomplete="new-password" [class.invalide]="discordance()" />
              @if (discordance()) { <p class="field-error">Les mots de passe ne correspondent pas.</p> }
            </div>
            <button class="btn btn-primary" type="submit" [disabled]="enCours()">Changer le mot de passe</button>
          </form>
        }
      </div>
    </div>
  `,
  styles: [`
    .page { max-width: 760px; padding-block: 28px 8px; }
    .pills { margin-bottom: 24px; }
    .identite { display: flex; align-items: center; gap: 16px; margin-bottom: 22px; }
    .identite small { display: block; }
    .avatar { display: grid; place-items: center; width: 64px; height: 64px; border: 2px solid var(--c-green); border-radius: 50%; font-size: 1.3rem; font-weight: 700; }
    .aide { margin: 6px 0 0; color: var(--c-muted); font-size: .88rem; }
    .titre-secu { font-size: 1.2rem; }
  `],
})
export class ProfilComponent {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(ProfilService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);

  protected readonly onglet = signal<'profil' | 'securite'>('profil');
  protected readonly profil = signal<Profil | null>(null);
  protected readonly chargement = signal(true);
  protected readonly enCours = signal(false);
  protected readonly erreurProfil = signal<string | null>(null);
  protected readonly erreurMdp = signal<string | null>(null);
  protected readonly voir = signal(false);

  protected readonly formProfil = this.fb.nonNullable.group({
    prenom: ['', [Validators.required, Validators.maxLength(100)]],
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    telephone: ['', [Validators.pattern(/^\+?[0-9 .()-]{8,20}$/)]],
  });

  protected readonly formMdp = this.fb.nonNullable.group(
    {
      actuel: ['', [Validators.required]],
      nouveau: ['', [Validators.required, motDePasseValide]],
      confirmation: ['', [Validators.required]],
    },
    { validators: [correspondance('nouveau', 'confirmation')] },
  );
  protected readonly nouveau = toSignal(this.formMdp.controls.nouveau.valueChanges, { initialValue: '' });

  constructor() {
    this.api.consulter().pipe(takeUntilDestroyed()).subscribe({
      next: (p) => {
        this.profil.set(p);
        this.formProfil.patchValue({ prenom: p.prenom, nom: p.nom, telephone: p.telephone ?? '' });
        this.chargement.set(false);
      },
      error: (err: unknown) => {
        this.erreurProfil.set(lireErreur(err).message);
        this.chargement.set(false);
      },
    });
  }

  protected libelleRole(): string {
    const role = this.auth.role();
    return role ? LIBELLES_ROLE[role] : '';
  }

  protected erreurP(nom: 'prenom' | 'nom' | 'telephone'): string | null {
    const libelles = { prenom: 'Le prénom', nom: 'Le nom', telephone: 'Le numéro de téléphone' };
    return messageErreur(this.formProfil.controls[nom], libelles[nom]);
  }

  protected discordance(): boolean {
    return !!this.formMdp.errors?.['correspondance'] && this.formMdp.controls.confirmation.touched;
  }

  protected enregistrerProfil(event: Event): void {
    event.preventDefault();
    if (this.formProfil.invalid) {
      this.formProfil.markAllAsTouched();
      return;
    }
    const v = this.formProfil.getRawValue();
    this.enCours.set(true);
    this.erreurProfil.set(null);
    this.api.modifier({ prenom: v.prenom.trim(), nom: v.nom.trim(), telephone: v.telephone.trim() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (p) => {
          this.enCours.set(false);
          this.profil.set(p);
          this.auth.mettreAJourIdentite(p.prenom, p.nom);
          this.formProfil.patchValue({ prenom: p.prenom, nom: p.nom, telephone: p.telephone ?? '' });
          this.toast.succes('Profil mis à jour.');
        },
        error: (err: unknown) => {
          this.enCours.set(false);
          const e = lireErreur(err);
          this.erreurProfil.set([e.message, ...e.details].join(' '));
        },
      });
  }

  protected changerMotDePasse(event: Event): void {
    event.preventDefault();
    if (this.formMdp.invalid) {
      this.formMdp.markAllAsTouched();
      this.erreurMdp.set('Vérifiez les champs : mot de passe actuel, règles du nouveau mot de passe et confirmation.');
      return;
    }
    const v = this.formMdp.getRawValue();
    this.enCours.set(true);
    this.erreurMdp.set(null);
    this.api.changerMotDePasse(v.actuel, v.nouveau).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.enCours.set(false);
        // Les sessions sont révoquées côté serveur : on repart d'une connexion propre
        this.auth.deconnexion();
        void this.router.navigate(['/connexion'], { queryParams: { mdp: 1 } });
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        const e = lireErreur(err);
        this.erreurMdp.set([e.message, ...e.details].join(' '));
      },
    });
  }
}
