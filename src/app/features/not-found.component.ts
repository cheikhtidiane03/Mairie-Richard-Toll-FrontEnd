import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="container vide-page">
      <p class="code">404</p>
      <h1>Page introuvable</h1>
      <p class="muted">La page que vous cherchez n'existe pas ou a été déplacée.</p>
      <a class="btn btn-primary" routerLink="/">Retour à l'accueil</a>
    </div>
  `,
  styles: [`.vide-page { padding-block: 80px; text-align: center; } .code { margin: 0; color: var(--c-green); font-size: 5rem; font-weight: 700; line-height: 1; }`],
})
export class NotFoundComponent {}
