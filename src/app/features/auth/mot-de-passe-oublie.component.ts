import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { lireErreur } from '../../core/util/api-error';
import { AuthLayoutComponent } from '../../layout/auth-layout.component';
import { messageErreur } from '../../shared/form-utils';

@Component({
  selector: 'app-mot-de-passe-oublie',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, AuthLayoutComponent],
  template: `
    <app-auth-layout>
      <h1 class="titre">Mot de passe oublié</h1>
      <p class="sous muted">Saisissez votre adresse email : nous vous enverrons un lien pour choisir un nouveau mot de passe.</p>

      @if (message()) {
        <p class="alert alert-success" role="status">{{ message() }}</p>
        <a class="btn btn-outline btn-block" routerLink="/connexion">Retour à la connexion</a>
      } @else {
        @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }
        <form [formGroup]="form" (ngSubmit)="soumettre()" novalidate>
          <div class="field">
            <label for="email">Adresse email <span class="req">*</span></label>
            <input id="email" class="input" type="email" formControlName="email" autocomplete="email" placeholder="vous@exemple.com" [class.invalide]="!!erreurEmail()" />
            @if (erreurEmail(); as e) { <p class="field-error">{{ e }}</p> }
          </div>
          <button class="btn btn-primary btn-block" type="submit" [disabled]="enCours()">
            @if (enCours()) { Envoi en cours… } @else { Envoyer le lien }
          </button>
        </form>
        <p class="bas"><a routerLink="/connexion">Retour à la connexion</a></p>
      }
    </app-auth-layout>
  `,
  styles: [`
    .titre { margin-bottom: 4px; text-align: center; font-size: 1.7rem; }
    .sous { margin-bottom: 24px; text-align: center; }
    .bas { margin: 22px 0 0; text-align: center; }
  `],
})
export class MotDePasseOublieComponent {
  private readonly auth = inject(AuthService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  protected erreurEmail(): string | null {
    return messageErreur(this.form.controls.email, "L'adresse email");
  }

  protected soumettre(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.auth.motDePasseOublie(this.form.controls.email.value.trim()).subscribe({
      next: (r) => {
        this.enCours.set(false);
        this.message.set(r.message);
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }
}
