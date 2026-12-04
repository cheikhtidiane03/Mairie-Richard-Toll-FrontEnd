import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { Subscription, catchError, interval, of, switchMap, take } from 'rxjs';
import { DemandeDetail, MoyenPaiement, Paiement } from '../../core/models/demande.models';
import { DemandeService } from '../../core/services/demande.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';

/**
 * Paiement en ligne. La page de l'opérateur s'ouvre dans un nouvel onglet ; pendant ce temps on interroge le
 * backend toutes les 3 secondes (30 minutes au plus) et la page se met à jour dès que le paiement est confirmé.
 */
@Component({
  selector: 'app-demande-paiement',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, FcfaPipe],
  template: `
    <section class="card">
      <h3>Paiement des frais</h3>
      <p class="montant">{{ demande().montant | fcfa }}</p>

      @if (chargement()) {
        <div class="spinner" role="status" aria-label="Chargement"></div>
      } @else {
        @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }

        @if (paiement(); as p) {
          @if (p.statut === 'EN_ATTENTE') {
            <p class="alert alert-info">
              Votre paiement par {{ libelleMoyen(p.moyen) }} est prêt. Ouvrez la page de paiement, confirmez-le,
              puis revenez ici : cette page se met à jour toute seule.
            </p>
            <a class="btn btn-primary btn-block" [attr.href]="p.lienPaiement" target="_blank" rel="noopener">
              Ouvrir la page de paiement <mat-icon>open_in_new</mat-icon>
            </a>
            <p class="attente"><span class="petit-spinner"></span> Vérification automatique du paiement…</p>
            <button type="button" class="btn btn-outline btn-block" (click)="annuler()" [disabled]="enCours()">Annuler ce paiement</button>
          } @else if (p.statut === 'ECHEC' || p.statut === 'ANNULE') {
            <p class="alert alert-error">Le dernier paiement ({{ libelleMoyen(p.moyen) }}) n'a pas abouti. Vous pouvez réessayer.</p>
          }
        }

        @if (!paiement() || paiement()?.statut !== 'EN_ATTENTE') {
          <p class="muted">Choisissez votre moyen de paiement :</p>
          <div class="moyens">
            <button type="button" class="btn btn-outline" (click)="payer('WAVE')" [disabled]="enCours()">Payer avec Wave</button>
            <button type="button" class="btn btn-outline" (click)="payer('ORANGE_MONEY')" [disabled]="enCours()">Payer avec Orange Money</button>
          </div>
        }
        <p class="especes muted">
          <mat-icon>storefront</mat-icon>
          Vous pouvez aussi régler en espèces au guichet de la mairie, en indiquant le numéro de demande
          <strong>{{ demande().id }}</strong> : un reçu vous sera remis.
        </p>
      }
    </section>
  `,
  styles: [`
    .montant { margin: 0 0 16px; font-size: 2rem; font-weight: 700; color: var(--c-accent-text); }
    .moyens { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 18px; }
    @media (max-width: 560px) { .moyens { grid-template-columns: 1fr; } }
    .attente { display: flex; align-items: center; gap: 10px; margin: 14px 0; color: var(--c-muted); }
    .petit-spinner { width: 16px; height: 16px; border: 2px solid var(--c-mint-strong); border-top-color: var(--c-green); border-radius: 50%; animation: tourne .8s linear infinite; }
    .especes { display: flex; gap: 10px; margin: 8px 0 0; font-size: .95rem; }
  `],
})
export class DemandePaiementComponent implements OnInit {
  readonly demande = input.required<DemandeDetail>();
  /** Émis quand le paiement est confirmé : la page parente recharge la demande. */
  readonly paye = output<void>();

  private readonly api = inject(DemandeService);
  private readonly destroyRef = inject(DestroyRef);
  private sondage: Subscription | null = null;

  protected readonly paiement = signal<Paiement | null>(null);
  protected readonly chargement = signal(true);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => this.arreterSondage());
  }

  ngOnInit(): void {
    // 404 = aucune tentative de paiement pour l'instant
    this.api.paiement(this.demande().id).pipe(catchError(() => of(null)), takeUntilDestroyed(this.destroyRef)).subscribe((p) => {
      this.chargement.set(false);
      this.appliquer(p);
    });
  }

  protected payer(moyen: MoyenPaiement): void {
    this.enCours.set(true);
    this.erreur.set(null);
    this.api.initierPaiement(this.demande().id, moyen).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (p) => {
        this.enCours.set(false);
        this.appliquer(p);
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }

  protected annuler(): void {
    this.enCours.set(true);
    this.erreur.set(null);
    this.api.annulerPaiement(this.demande().id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (p) => {
        this.enCours.set(false);
        this.arreterSondage();
        this.paiement.set(p);
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }

  protected libelleMoyen(moyen: MoyenPaiement): string {
    return moyen === 'WAVE' ? 'Wave' : moyen === 'ORANGE_MONEY' ? 'Orange Money' : 'espèces';
  }

  private appliquer(p: Paiement | null): void {
    this.paiement.set(p);
    if (p?.statut === 'EN_ATTENTE') {
      this.demarrerSondage();
    } else if (p?.statut === 'REUSSI') {
      this.paye.emit();
    }
  }

  private demarrerSondage(): void {
    this.arreterSondage();
    this.sondage = interval(3000)
      .pipe(
        take(600),
        switchMap(() => this.api.paiement(this.demande().id).pipe(catchError(() => of(null)))),
      )
      .subscribe((p) => {
        if (!p) {
          return;
        }
        this.paiement.set(p);
        if (p.statut !== 'EN_ATTENTE') {
          this.arreterSondage();
          if (p.statut === 'REUSSI') {
            this.paye.emit();
          }
        }
      });
  }

  private arreterSondage(): void {
    this.sondage?.unsubscribe();
    this.sondage = null;
  }
}
