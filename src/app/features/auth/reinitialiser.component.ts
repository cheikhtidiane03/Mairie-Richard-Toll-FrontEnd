import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { AuthLayoutComponent } from '../../layout/auth-layout.component';
import { correspondance, messageErreur, motDePasseValide } from '../../shared/form-utils';
import { PasswordStrengthComponent } from '../../shared/password-strength.component';

/** Page ouverte depuis le lien reçu par email : /reinitialiser-mot-de-passe?token=... */
@Component({
  selector: 'app-reinitialiser',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, AuthLayoutComponent, PasswordStrengthComponent],
  template: `
    <app-auth-layout>
      <h1 class="titre">Nouveau mot de passe</h1>

      @if (!token) {
        <p class="alert alert-error" role="alert">Ce lien est incomplet. Demandez un nouveau lien de réinitialisation.</p>
        <a class="btn btn-primary btn-block" routerLink="/mot-de-passe-oublie">Demander un nouveau lien</a>
      } @else {
        <p class="sous muted">Choisissez un mot de passe que vous n'utilisez nulle part ailleurs.</p>
        @if (erreur()) {
          <p class="alert alert-error" role="alert">{{ erreur() }} <a routerLink="/mot-de-passe-oublie">Demander un nouveau lien</a></p>
        }
        <form [formGroup]="form" (ngSubmit)="soumettre()" novalidate>
          <div class="field">
            <label for="mdp">Nouveau mot de passe <span class="req">*</span></label>
            <div class="input-group">
              <input id="mdp" class="input" [type]="voir() ? 'text' : 'password'" formControlName="motDePasse" autocomplete="new-password" [class.invalide]="!!erreurMdp()" />
              <button type="button" class="oeil" (click)="voir.set(!voir())" [attr.aria-label]="voir() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'">
                <mat-icon>{{ voir() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
            </div>
          </div>
          <app-password-strength [valeur]="mdp()" />

          <div class="field">
            <label for="confirmation">Confirmer le mot de passe <span class="req">*</span></label>
            <input id="confirmation" class="input" [type]="voir() ? 'text' : 'password'" formControlName="confirmation" autocomplete="new-password" [class.invalide]="discordance()" />
            @if (discordance()) { <p class="field-error">Les mots de passe ne correspondent pas.</p> }
          </div>

          <button class="btn btn-primary btn-block" type="submit" [disabled]="enCours()">
            @if (enCours()) { Enregistrement… } @else { Enregistrer le mot de passe }
          </button>
        </form>
      }
    </app-auth-layout>
  `,
  styles: [`
    .titre { margin-bottom: 4px; text-align: center; font-size: 1.7rem; }
    .sous { margin-bottom: 22px; text-align: center; }
  `],
})
export class ReinitialiserComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');
  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      motDePasse: ['', [Validators.required, motDePasseValide]],
      confirmation: ['', [Validators.required]],
    },
    { validators: [correspondance('motDePasse', 'confirmation')] },
  );
  protected readonly mdp = toSignal(this.form.controls.motDePasse.valueChanges, { initialValue: '' });
  protected readonly voir = signal(false);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);

  protected erreurMdp(): string | null {
    return messageErreur(this.form.controls.motDePasse, 'Le mot de passe');
  }

  protected discordance(): boolean {
    return !!this.form.errors?.['correspondance'] && this.form.controls.confirmation.touched;
  }

  protected soumettre(): void {
    if (this.form.invalid || !this.token) {
      this.form.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.auth.reinitialiser(this.token, this.form.controls.motDePasse.value).subscribe({
      next: () => {
        this.enCours.set(false);
        this.toast.succes('Mot de passe modifié. Vous pouvez vous connecter.');
        void this.router.navigateByUrl('/connexion');
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }
}
