import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { APP_CONFIG } from '../../core/config/app-config';
import { Role } from '../../core/models/api.models';
import { lireErreur } from '../../core/util/api-error';
import { AuthLayoutComponent } from '../../layout/auth-layout.component';
import { messageErreur } from '../../shared/form-utils';

@Component({
  selector: 'app-connexion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, AuthLayoutComponent],
  template: `
    <app-auth-layout>
      <h1 class="titre">Connectez-vous à votre compte</h1>
      <p class="sous muted">Accédez à vos services et suivez vos démarches</p>

      @if (expire) { <p class="alert alert-info">Votre session a expiré. Reconnectez-vous pour continuer.</p> }
      @if (mdpChange) { <p class="alert alert-success">Mot de passe modifié. Reconnectez-vous avec votre nouveau mot de passe.</p> }
      @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }

      <form [formGroup]="form" (ngSubmit)="soumettre()" novalidate>
        <div class="field">
          <label for="email">Adresse email <span class="req">*</span></label>
          <input id="email" class="input" type="email" formControlName="email" autocomplete="email"
                 placeholder="vous@exemple.com" [class.invalide]="!!erreurChamp('email')" />
          @if (erreurChamp('email'); as e) { <p class="field-error">{{ e }}</p> }
        </div>

        <div class="field">
          <label for="mdp">Mot de passe <span class="req">*</span></label>
          <div class="input-group">
            <input id="mdp" class="input" [type]="voir() ? 'text' : 'password'" formControlName="motDePasse"
                   autocomplete="current-password" placeholder="Votre mot de passe" [class.invalide]="!!erreurChamp('motDePasse')" />
            <button type="button" class="oeil" (click)="voir.set(!voir())"
                    [attr.aria-label]="voir() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'">
              <mat-icon>{{ voir() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </div>
          @if (erreurChamp('motDePasse'); as e) { <p class="field-error">{{ e }}</p> }
        </div>

        <p class="oublie"><a routerLink="/mot-de-passe-oublie">Mot de passe oublié ?</a></p>
        <button class="btn btn-primary btn-block" type="submit" [disabled]="enCours()">
          @if (enCours()) { Connexion en cours… } @else { Se connecter }
        </button>
      </form>

      @if (googleActif) {
        <p class="ou muted">ou</p>
        <button type="button" class="btn btn-outline btn-block" (click)="connexionGoogle()">Continuer avec Google</button>
      }

      <p class="bas">Pas encore de compte ? <a routerLink="/inscription">Créer un compte</a></p>
    </app-auth-layout>
  `,
  styles: [`
    .titre { margin-bottom: 4px; text-align: center; font-size: 1.7rem; }
    .sous { margin-bottom: 24px; text-align: center; }
    .oublie { margin: -6px 0 18px; text-align: right; font-weight: 500; }
    .ou { margin: 18px 0; text-align: center; }
    .bas { margin: 22px 0 0; text-align: center; }
  `],
})
export class ConnexionComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.required]],
  });
  protected readonly voir = signal(false);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly googleActif = APP_CONFIG.googleActif;
  protected readonly expire = this.route.snapshot.queryParamMap.has('expire');
  protected readonly mdpChange = this.route.snapshot.queryParamMap.has('mdp');

  protected erreurChamp(nom: 'email' | 'motDePasse'): string | null {
    return messageErreur(this.form.controls[nom], nom === 'email' ? "L'adresse email" : 'Le mot de passe');
  }

  protected soumettre(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.auth.connexion(this.form.getRawValue()).subscribe({
      next: (r) => {
        this.enCours.set(false);
        void this.router.navigateByUrl(this.destination(r.role));
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        const e = lireErreur(err);
        this.erreur.set(e.statut === 401 ? 'Email ou mot de passe incorrect.' : e.message);
      },
    });
  }

  protected connexionGoogle(): void {
    globalThis.location.href = '/oauth2/authorization/google';
  }

  /** Retourne à la page visée avant la connexion, sauf adresse externe suspecte. */
  private destination(role: Role): string {
    const retour = this.route.snapshot.queryParamMap.get('returnUrl');
    return retour && retour.startsWith('/') && !retour.startsWith('//') ? retour : this.auth.accueilPour(role);
  }
}
