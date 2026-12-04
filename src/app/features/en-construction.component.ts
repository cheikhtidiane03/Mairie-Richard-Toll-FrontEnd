import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../core/auth/auth.service';

/** Page provisoire des écrans qui arrivent dans les prochains lots. */
@Component({
  selector: 'app-en-construction',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  template: `
    <div class="container page">
      <div class="card centre">
        <mat-icon class="grand">construction</mat-icon>
        <h1>{{ titre }}</h1>
        <p class="muted">Cet écran arrive dans un prochain lot du frontend. Le backend correspondant est déjà prêt.</p>
        @if (auth.user(); as u) { <p>Connecté : <strong>{{ u.prenom }} {{ u.nom }}</strong> ({{ u.role }})</p> }
        <p class="actions">
          <a class="btn btn-primary" routerLink="/demarches">Voir les démarches</a>
          <button type="button" class="btn btn-outline" (click)="auth.deconnexion()">Se déconnecter</button>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .page { max-width: 640px; padding-block: 56px; }
    .grand { width: 64px; height: 64px; font-size: 56px; color: var(--c-green); }
    .actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 12px; margin-top: 20px; }
  `],
})
export class EnConstructionComponent {
  protected readonly auth = inject(AuthService);
  protected readonly titre = String(inject(ActivatedRoute).snapshot.data['titre'] ?? 'Bientôt disponible');
}
