import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ReclamationAgent } from '../../core/models/personnel.models';
import { ReclamationPersonnelService } from '../../core/services/reclamation-personnel.service';
import { lireErreur } from '../../core/util/api-error';
import { MaillonFil, PageHeroComponent } from '../../shared/page-hero.component';
import { ReclamationAgentCarteComponent } from './reclamation-agent-carte.component';

/** Une seule réclamation (lien des notifications). */
@Component({
  selector: 'app-reclamation-agent-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeroComponent, ReclamationAgentCarteComponent],
  template: `
    <app-page-hero titre="Réclamation" [fil]="fil()" />
    <div class="container page">
      @if (chargement()) {
        <div class="spinner" role="status" aria-label="Chargement"></div>
      } @else if (erreur()) {
        <p class="alert alert-error">{{ erreur() }}</p>
        <a class="btn btn-outline" routerLink="/agent/reclamations">Retour aux réclamations</a>
      } @else if (reclamation(); as r) {
        <app-reclamation-agent-carte [reclamation]="r" (modifiee)="reclamation.set($event)" />
      }
    </div>
  `,
  styles: [`.page { max-width: 900px; padding-block: 28px 8px; }`],
})
export class ReclamationAgentDetailComponent {
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  protected readonly reclamation = signal<ReclamationAgent | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);
  protected readonly fil = computed<MaillonFil[]>(() => [{ label: 'Réclamations', lien: '/agent/reclamations' }, { label: 'Réclamation n° ' + this.id }]);

  constructor() {
    inject(ReclamationPersonnelService).consulter(this.id).pipe(takeUntilDestroyed()).subscribe({
      next: (r) => {
        this.reclamation.set(r);
        this.chargement.set(false);
      },
      error: (err: unknown) => {
        this.erreur.set(lireErreur(err).message);
        this.chargement.set(false);
      },
    });
  }
}
