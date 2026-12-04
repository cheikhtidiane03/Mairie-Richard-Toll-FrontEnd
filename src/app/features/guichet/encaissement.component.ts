import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { DemandeDetail, Paiement } from '../../core/models/demande.models';
import { AccueilService } from '../../core/services/accueil.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';

/** Encaissement en espèces d'une demande en attente de paiement. */
@Component({
  selector: 'app-encaissement',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, FcfaPipe],
  template: `
    <section class="card">
      <h3>Encaisser en espèces</h3>
      <p class="du">À régler : <strong>{{ demande().montant | fcfa }}</strong></p>
      <p class="muted">Vérifiez le montant remis par le citoyen avant de confirmer. Le montant saisi doit être égal aux frais de la démarche ; un reçu sera généré.</p>
      @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }
      <form (submit)="encaisser($event)" novalidate>
        <div class="field">
          <label for="montant-recu">Montant reçu (FCFA)</label>
          <input id="montant-recu" class="input" inputmode="decimal" [formControl]="montant" />
        </div>
        <button type="submit" class="btn btn-primary" [disabled]="montant.invalid || enCours()">Confirmer l'encaissement</button>
      </form>
    </section>
  `,
  styles: [`
    h3 { font-size: 1.2rem; }
    .du { margin: 0 0 8px; font-size: 1.15rem; }
    .du strong { color: var(--c-accent-text); font-size: 1.6rem; }
  `],
})
export class EncaissementComponent implements OnInit {
  readonly demande = input.required<DemandeDetail>();
  /** Émis quand le paiement est enregistré (le reçu est alors disponible). */
  readonly encaisse = output<Paiement>();

  private readonly api = inject(AccueilService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly montant = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)] });
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);

  ngOnInit(): void {
    this.montant.setValue(String(this.demande().montant));
  }

  protected encaisser(event: Event): void {
    event.preventDefault();
    if (this.montant.invalid || this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.api.encaisser(this.demande().id, Number(this.montant.value.replace(',', '.'))).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (p) => {
        this.enCours.set(false);
        this.encaisse.emit(p);
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }
}
