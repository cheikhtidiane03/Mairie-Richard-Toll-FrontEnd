import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AgentCharge, DemandeAgentDetail } from '../../core/models/personnel.models';
import { PersonnelService } from '../../core/services/personnel.service';
import { lireErreur } from '../../core/util/api-error';

/** Chef de service : affecter ou réaffecter la demande à un agent de son périmètre. */
@Component({
  selector: 'app-action-affecter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="action">
      <h4>{{ demande().agent ? 'Réaffecter la demande' : 'Affecter la demande' }}</h4>
      @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }
      @if (chargement()) {
        <div class="spinner" role="status" aria-label="Chargement"></div>
      } @else {
        <div class="field">
          <label for="agent-choisi">Agent</label>
          <select id="agent-choisi" class="input" #s (change)="choix.set(s.value ? +s.value : null)">
            <option value="">Choisir un agent…</option>
            @for (a of agents(); track a.id) {
              <option [value]="a.id" [selected]="a.id === choix()">{{ a.prenom }} {{ a.nom }} · {{ a.demandesEnCours }} en cours</option>
            }
          </select>
        </div>
        <div class="actions">
          <button type="button" class="btn btn-primary" (click)="affecter()" [disabled]="choix() === null || enCours()">Affecter</button>
          <button type="button" class="btn btn-outline" (click)="annulee.emit()">Annuler</button>
        </div>
      }
    </div>
  `,
  styles: [`h4 { margin: 0 0 12px; font-size: 1.1rem; } .actions { display: flex; flex-wrap: wrap; gap: 10px; }`],
})
export class ActionAffecterComponent implements OnInit {
  readonly demande = input.required<DemandeAgentDetail>();
  readonly modifiee = output<DemandeAgentDetail>();
  readonly annulee = output<void>();

  private readonly api = inject(PersonnelService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly agents = signal<AgentCharge[]>([]);
  protected readonly choix = signal<number | null>(null);
  protected readonly chargement = signal(true);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);

  ngOnInit(): void {
    this.choix.set(this.demande().agent?.id ?? null);
    this.api.agents().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (liste) => {
        this.agents.set(liste);
        this.chargement.set(false);
      },
      error: (err: unknown) => {
        this.erreur.set(lireErreur(err).message);
        this.chargement.set(false);
      },
    });
  }

  protected affecter(): void {
    const agentId = this.choix();
    if (agentId === null || this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.api.affecter(this.demande().id, agentId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => {
        this.enCours.set(false);
        this.modifiee.emit(d);
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }
}
