import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { StatutDemande } from '../core/models/api.models';
import { CLASSES_STATUT, LIBELLES_STATUT } from './statut-demande';

@Component({
  selector: 'app-statut-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="classe()">{{ libelle() }}</span>`,
})
export class StatutBadgeComponent {
  readonly statut = input.required<StatutDemande>();
  protected readonly libelle = computed(() => LIBELLES_STATUT[this.statut()]);
  protected readonly classe = computed(() => CLASSES_STATUT[this.statut()]);
}
