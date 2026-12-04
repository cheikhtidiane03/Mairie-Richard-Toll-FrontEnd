import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { DemandeAgentDetail } from '../../core/models/personnel.models';
import { PersonnelService } from '../../core/services/personnel.service';
import { lireErreur } from '../../core/util/api-error';

/** Rejet motivé d'une demande. */
@Component({
  selector: 'app-action-rejeter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <form class="action" (submit)="rejeter($event)" novalidate>
      <h4>Rejeter la demande</h4>
      @if (demande().paiement?.statut === 'REUSSI') {
        <p class="alert alert-info">Cette demande a été payée : un remboursement sera à prévoir après le rejet.</p>
      }
      @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }
      <div class="field">
        <label for="motif-rejet">Motif du rejet <span class="req">*</span></label>
        <textarea id="motif-rejet" class="input" rows="4" maxlength="1000" [formControl]="motif"
                  placeholder="Expliquez clairement au citoyen pourquoi sa demande est rejetée (10 caractères minimum)"></textarea>
      </div>
      <div class="actions">
        <button type="submit" class="btn btn-danger" [disabled]="motif.invalid || enCours()">Confirmer le rejet</button>
        <button type="button" class="btn btn-outline" (click)="annulee.emit()">Annuler</button>
      </div>
    </form>
  `,
  styles: [`
    h4 { margin: 0 0 12px; font-size: 1.1rem; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .btn-danger { background: #c4261b; color: #fff; }
    .btn-danger:hover { background: #b3261e; }
  `],
})
export class ActionRejeterComponent {
  readonly demande = input.required<DemandeAgentDetail>();
  readonly modifiee = output<DemandeAgentDetail>();
  readonly annulee = output<void>();

  private readonly api = inject(PersonnelService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly motif = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(10), Validators.maxLength(1000)] });
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);

  protected rejeter(event: Event): void {
    event.preventDefault();
    if (this.motif.invalid || this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.api.rejeter(this.demande().id, this.motif.value.trim()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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
