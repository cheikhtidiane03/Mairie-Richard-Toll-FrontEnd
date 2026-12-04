import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { AuthLayoutComponent } from '../../layout/auth-layout.component';
import { correspondance, messageErreur, motDePasseValide } from '../../shared/form-utils';
import { PasswordStrengthComponent } from '../../shared/password-strength.component';

type Champ = 'prenom' | 'nom' | 'email' | 'telephone' | 'motDePasse' | 'confirmation';

@Component({
  selector: 'app-inscription',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, AuthLayoutComponent, PasswordStrengthComponent],
  template: `
    <app-auth-layout>
      <h1 class="titre">Créer un compte</h1>
      <p class="sous muted">Effectuez vos démarches municipales en ligne, sans vous déplacer</p>

      @if (erreurs().length > 0) {
        <div class="alert alert-error" role="alert"><ul>@for (m of erreurs(); track m) { <li>{{ m }}</li> }</ul></div>
      }

      <form [formGroup]="form" (ngSubmit)="soumettre()" novalidate>
        <div class="deux-colonnes">
          <div class="field">
            <label for="prenom">Prénom <span class="req">*</span></label>
            <input id="prenom" class="input" formControlName="prenom" autocomplete="given-name" placeholder="Votre prénom" [class.invalide]="!!erreurChamp('prenom')" />
            @if (erreurChamp('prenom'); as e) { <p class="field-error">{{ e }}</p> }
          </div>
          <div class="field">
            <label for="nom">Nom <span class="req">*</span></label>
            <input id="nom" class="input" formControlName="nom" autocomplete="family-name" placeholder="Votre nom" [class.invalide]="!!erreurChamp('nom')" />
            @if (erreurChamp('nom'); as e) { <p class="field-error">{{ e }}</p> }
          </div>
        </div>

        <div class="field">
          <label for="email">Adresse email <span class="req">*</span></label>
          <input id="email" class="input" type="email" formControlName="email" autocomplete="email" placeholder="vous@exemple.com" [class.invalide]="!!erreurChamp('email')" />
          @if (erreurChamp('email'); as e) { <p class="field-error">{{ e }}</p> }
        </div>

        <div class="field">
          <label for="telephone">Numéro de téléphone (facultatif)</label>
          <div class="tel">
            <span class="prefixe"><span class="drapeau"></span> +221</span>
            <input id="telephone" class="input" type="tel" formControlName="telephone" autocomplete="tel-national" placeholder="77 123 45 67" [class.invalide]="!!erreurChamp('telephone')" />
          </div>
          @if (erreurChamp('telephone'); as e) { <p class="field-error">{{ e }}</p> }
        </div>

        <div class="field">
          <label for="mdp">Mot de passe <span class="req">*</span></label>
          <div class="input-group">
            <input id="mdp" class="input" [type]="voir() ? 'text' : 'password'" formControlName="motDePasse" autocomplete="new-password" [class.invalide]="!!erreurChamp('motDePasse')" />
            <button type="button" class="oeil" (click)="voir.set(!voir())" [attr.aria-label]="voir() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'">
              <mat-icon>{{ voir() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </div>
        </div>
        <app-password-strength [valeur]="mdp()" />

        <div class="field">
          <label for="confirmation">Confirmer le mot de passe <span class="req">*</span></label>
          <input id="confirmation" class="input" [type]="voir() ? 'text' : 'password'" formControlName="confirmation" autocomplete="new-password" [class.invalide]="!!erreurChamp('confirmation') || discordance()" />
          @if (erreurChamp('confirmation'); as e) { <p class="field-error">{{ e }}</p> }
          @else if (discordance()) { <p class="field-error">Les mots de passe ne correspondent pas.</p> }
        </div>

        <button class="btn btn-primary btn-block" type="submit" [disabled]="enCours()">
          @if (enCours()) { Création en cours… } @else { Créer mon compte }
        </button>
      </form>

      <p class="bas">Vous avez déjà un compte ? <a routerLink="/connexion">Se connecter</a></p>
    </app-auth-layout>
  `,
  styles: [`
    .titre { margin-bottom: 4px; text-align: center; font-size: 1.7rem; }
    .sous { margin-bottom: 22px; text-align: center; }
    .bas { margin: 22px 0 0; text-align: center; }
  `],
})
export class InscriptionComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      prenom: ['', [Validators.required, Validators.maxLength(100)]],
      nom: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
      telephone: ['', [Validators.pattern(/^[0-9 ]{8,13}$/)]],
      motDePasse: ['', [Validators.required, motDePasseValide]],
      confirmation: ['', [Validators.required]],
    },
    { validators: [correspondance('motDePasse', 'confirmation')] },
  );

  protected readonly mdp = toSignal(this.form.controls.motDePasse.valueChanges, { initialValue: '' });
  protected readonly voir = signal(false);
  protected readonly enCours = signal(false);
  protected readonly erreurs = signal<string[]>([]);

  private readonly libelles: Record<Champ, string> = {
    prenom: 'Le prénom',
    nom: 'Le nom',
    email: "L'adresse email",
    telephone: 'Le numéro de téléphone',
    motDePasse: 'Le mot de passe',
    confirmation: 'La confirmation',
  };

  protected erreurChamp(nom: Champ): string | null {
    return messageErreur(this.form.controls[nom], this.libelles[nom]);
  }

  protected discordance(): boolean {
    return !!this.form.errors?.['correspondance'] && this.form.controls.confirmation.touched;
  }

  protected soumettre(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const chiffres = v.telephone.replace(/\D/g, '');
    const telephone = chiffres ? (chiffres.startsWith('221') && chiffres.length === 12 ? '+' + chiffres : '+221' + chiffres) : undefined;

    this.enCours.set(true);
    this.erreurs.set([]);
    this.auth
      .inscription({ prenom: v.prenom.trim(), nom: v.nom.trim(), email: v.email.trim(), motDePasse: v.motDePasse, telephone })
      .subscribe({
        next: (r) => {
          this.enCours.set(false);
          this.toast.succes(`Bienvenue ${r.prenom} ! Votre compte est créé.`);
          void this.router.navigateByUrl(this.auth.accueilPour(r.role));
        },
        error: (err: unknown) => {
          this.enCours.set(false);
          const e = lireErreur(err);
          this.erreurs.set(e.statut === 409 ? ['Un compte existe déjà avec cette adresse email.'] : [e.message, ...e.details]);
        },
      });
  }
}
