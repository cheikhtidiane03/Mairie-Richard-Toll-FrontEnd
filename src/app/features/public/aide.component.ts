import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatExpansionModule } from '@angular/material/expansion';
import { FAQ } from '../../core/config/faq';
import { AssistanceComponent } from '../../shared/assistance.component';
import { AssistantControleService } from '../../core/services/assistant-controle.service';
import { PageHeroComponent } from '../../shared/page-hero.component';

@Component({
  selector: 'app-aide',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatExpansionModule, PageHeroComponent, AssistanceComponent],
  template: `
    <app-page-hero titre="Aide et support" [fil]="[{ label: 'Aide et support' }]" />
    <div class="container corps">
      <section class="bandeau-assistant">
        <div>
          <strong>Une question sur une démarche ?</strong>
          <span>L’assistant virtuel répond tout de suite aux questions courantes, à toute heure.</span>
        </div>
        <button type="button" class="btn btn-primary" (click)="assistant.ouvrir()">Discuter avec l’assistant</button>
      </section>

      <h2>Assistance en ligne</h2>
      <app-assistance />

      <h2 class="titre-faq">Questions fréquentes</h2>
      <mat-accordion>
        @for (q of faq; track q.question) {
          <mat-expansion-panel>
            <mat-expansion-panel-header><mat-panel-title>{{ q.question }}</mat-panel-title></mat-expansion-panel-header>
            <p>{{ q.reponse }}</p>
          </mat-expansion-panel>
        }
      </mat-accordion>
    </div>
  `,
  styles: [`
    .corps { padding-block: 36px 16px; }
    .titre-faq { margin-top: 44px; }
    .bandeau-assistant { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 32px; padding: 18px 22px; border: 1px solid var(--c-mint-strong); border-radius: 18px; background: var(--c-mint); }
    .bandeau-assistant div { display: flex; flex-direction: column; gap: 2px; }
  `],
})
export class AideComponent {
  protected readonly assistant = inject(AssistantControleService);
  protected readonly faq = FAQ;
}
