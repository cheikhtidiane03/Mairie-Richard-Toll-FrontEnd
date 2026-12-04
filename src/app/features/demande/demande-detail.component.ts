import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { catchError, of } from 'rxjs';
import { DemandeDetail, Paiement } from '../../core/models/demande.models';
import { DemandeService } from '../../core/services/demande.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';
import { MaillonFil, PageHeroComponent } from '../../shared/page-hero.component';
import { StatutBadgeComponent } from '../../shared/statut-badge.component';
import { DemandeFormulaireComponent } from './demande-formulaire.component';
import { DemandeMessagerieComponent } from './demande-messagerie.component';
import { DemandePaiementComponent } from './demande-paiement.component';
import { DemandeReclamationsComponent } from './demande-reclamations.component';
import { DemandeResumeComponent } from './demande-resume.component';
import { DemandeSuiviComponent } from './demande-suivi.component';

/** Page d'une demande : ce qu'il reste à faire selon son état, ses informations, le suivi, la messagerie. */
@Component({
  selector: 'app-demande-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink, DatePipe, MatIconModule, FcfaPipe, PageHeroComponent, StatutBadgeComponent,
    DemandeFormulaireComponent, DemandePaiementComponent, DemandeResumeComponent, DemandeSuiviComponent,
    DemandeMessagerieComponent, DemandeReclamationsComponent,
  ],
  template: `
    <app-page-hero titre="Ma demande" [fil]="fil()" />
    <div class="container page">
      @if (chargement()) {
        <div class="spinner" role="status" aria-label="Chargement"></div>
      } @else if (erreur()) {
        <p class="alert alert-error">{{ erreur() }}</p>
        <a class="btn btn-outline" routerLink="/espace/demandes">Retour à mes démarches</a>
      } @else if (demande(); as d) {
        <div class="entete">
          <div>
            <h2>{{ d.serviceNom }}</h2>
            <p class="muted">Demande n° {{ d.id }} · créée le {{ d.dateCreation | date: 'dd/MM/yyyy' }}</p>
          </div>
          <app-statut-badge [statut]="d.statut" />
        </div>

        <div class="colonnes">
          <div class="principal">
            @switch (d.statut) {
              @case ('BROUILLON') {
                <section class="card">
                  <h3>Complétez votre demande</h3>
                  <app-demande-formulaire [demande]="d" [mode]="'brouillon'" (demandeChange)="demande.set($event)" (terminee)="apresEnvoi($event)" />
                </section>
              }
              @case ('PAIEMENT_ATTENTE') {
                <app-demande-paiement [demande]="d" (paye)="apresPaiement()" />
              }
              @case ('COMPLEMENT_REQUIS') {
                @if (d.complement; as c) {
                  <section class="card complement">
                    <h3><mat-icon>upload_file</mat-icon> La mairie vous demande des éléments complémentaires</h3>
                    <p class="message">{{ c.message }}</p>
                    <small class="muted">Demandé le {{ c.dateDemande | date: 'dd/MM/yyyy' }}</small>
                  </section>
                }
                <section class="card">
                  <app-demande-formulaire [demande]="d" [mode]="'complement'" (demandeChange)="demande.set($event)" (terminee)="apresComplement()" />
                </section>
              }
              @case ('VALIDEE') {
                <section class="card validee">
                  <h3><mat-icon>verified</mat-icon> Votre demande est validée</h3>
                  @if (d.documentFinal; as doc) {
                    <p>Votre document est disponible : <strong>{{ doc.nomFichier }}</strong></p>
                    <button type="button" class="btn btn-primary" (click)="telechargerDocument(doc.nomFichier)"><mat-icon>download</mat-icon> Télécharger mon document</button>
                  } @else {
                    <p class="muted">Le document apparaîtra ici dès qu'il aura été déposé par la mairie.</p>
                  }
                </section>
              }
              @case ('REJETEE') {
                <section class="card rejetee">
                  <h3><mat-icon>cancel</mat-icon> Votre demande n'a pas pu être acceptée</h3>
                  @if (d.motifRejet) { <p><strong>Motif :</strong> {{ d.motifRejet }}</p> }
                  <p class="muted">Vous pouvez refaire la démarche en corrigeant ce qui a été signalé, ou saisir la mairie par une réclamation.</p>
                  <a class="btn btn-outline" [routerLink]="['/espace/nouvelle-demande', d.serviceId]">Refaire cette démarche</a>
                </section>
              }
              @default {
                <section class="card">
                  <h3><mat-icon>hourglass_top</mat-icon> Votre demande est en cours de traitement</h3>
                  <p class="muted">Un agent de la mairie l'examine. Vous serez prévenu par notification et par email dès qu'il y aura du nouveau. Cette page se met à jour automatiquement.</p>
                </section>
              }
            }

            @if (d.statut !== 'BROUILLON') {
              <section class="card">
                <h3>Informations transmises</h3>
                <app-demande-resume [demandeId]="d.id" [champs]="d.champs" />
              </section>
              <app-demande-messagerie [demandeId]="d.id" [ouverte]="messagerieOuverte()" />
              <app-demande-reclamations [demandeId]="d.id" />
            }
          </div>

          <aside class="lateral">
            <section class="card"><h3>Suivi</h3><app-demande-suivi [demande]="d" [paiement]="paiement()" /></section>
            <section class="card">
              <h3>Informations</h3>
              <p class="info"><mat-icon>payments</mat-icon> <strong>Frais :</strong> {{ d.montant | fcfa }}</p>
              @if (d.delaiLegal) { <p class="info"><mat-icon>schedule</mat-icon> <strong>Délai légal :</strong> {{ d.delaiLegal }} jour(s)</p> }
              @if (paye()) {
                <button type="button" class="btn btn-outline btn-block" (click)="telechargerRecu()"><mat-icon>receipt_long</mat-icon> Télécharger le reçu</button>
              }
              @if (d.statut === 'BROUILLON') {
                @if (!confirmerSuppression()) {
                  <button type="button" class="btn btn-outline btn-block danger" (click)="confirmerSuppression.set(true)">Supprimer ce brouillon</button>
                } @else {
                  <p>Supprimer définitivement ce brouillon et ses pièces ?</p>
                  <div class="actions">
                    <button type="button" class="btn btn-primary" (click)="supprimer()">Oui, supprimer</button>
                    <button type="button" class="btn btn-outline" (click)="confirmerSuppression.set(false)">Non</button>
                  </div>
                }
              }
            </section>
          </aside>
        </div>
      }
    </div>
  `,
  styles: [`
    .page { padding-block: 28px 8px; }
    .entete { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 20px; }
    .entete h2 { margin-bottom: 2px; }
    .entete p { margin: 0; }
    .colonnes { display: grid; grid-template-columns: 1fr 340px; gap: 24px; align-items: start; }
    .principal, .lateral { display: flex; flex-direction: column; gap: 20px; }
    .card h3 { display: flex; align-items: center; gap: 8px; font-size: 1.2rem; }
    .complement { border-color: var(--c-orange); background: var(--c-orange-soft); }
    .complement .message { white-space: pre-wrap; }
    .validee { border-color: var(--c-green); background: var(--c-mint); }
    .validee mat-icon { color: var(--c-green); }
    .rejetee { border-color: var(--c-red); background: var(--c-red-soft); }
    .rejetee mat-icon { color: var(--c-red); }
    .info { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; }
    .actions { display: flex; gap: 10px; }
    .danger { color: var(--c-red); border-color: var(--c-red); margin-top: 8px; }
    @media (max-width: 960px) { .colonnes { grid-template-columns: 1fr; } .lateral { order: -1; } }
  `],
})
export class DemandeDetailComponent {
  private readonly api = inject(DemandeService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly demande = signal<DemandeDetail | null>(null);
  protected readonly paiement = signal<Paiement | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);
  protected readonly confirmerSuppression = signal(false);

  protected readonly paye = computed(() => this.paiement()?.statut === 'REUSSI');
  protected readonly messagerieOuverte = computed(() => {
    const s = this.demande()?.statut;
    return s === 'PAIEMENT_ATTENTE' || s === 'EN_TRAITEMENT' || s === 'COMPLEMENT_REQUIS';
  });
  protected readonly fil = computed<MaillonFil[]>(() => [
    { label: 'Mes démarches', lien: '/espace/demandes' },
    { label: 'Demande n° ' + this.id },
  ]);

  constructor() {
    this.charger(true);
    // Pendant l'examen par la mairie, on rafraîchit la page toutes les 30 secondes pour voir la décision
    const minuteur = setInterval(() => {
      if (document.visibilityState === 'visible' && this.demande()?.statut === 'EN_TRAITEMENT') {
        this.charger(false);
      }
    }, 30_000);
    this.destroyRef.onDestroy(() => clearInterval(minuteur));
  }

  protected charger(initial = false): void {
    this.api.consulter(this.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => {
        this.demande.set(d);
        this.erreur.set(null);
        this.chargement.set(false);
        this.chargerPaiement(d);
      },
      error: (err: unknown) => {
        if (initial || !this.demande()) {
          this.erreur.set(lireErreur(err).message);
        }
        this.chargement.set(false);
      },
    });
  }

  protected apresEnvoi(d: DemandeDetail): void {
    this.demande.set(d);
    this.toast.succes('Votre demande a été envoyée.');
  }

  protected apresComplement(): void {
    this.toast.succes('Votre complément a été transmis à la mairie.');
    this.charger();
  }

  protected apresPaiement(): void {
    this.toast.succes('Paiement confirmé. Votre demande est en cours de traitement.');
    this.charger();
  }

  protected telechargerDocument(nom: string): void {
    this.api.telechargerDocument(this.id, nom);
  }

  protected telechargerRecu(): void {
    this.api.telechargerRecu(this.id);
  }

  protected supprimer(): void {
    this.api.supprimer(this.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.toast.succes('Brouillon supprimé.');
        void this.router.navigateByUrl('/espace/demandes');
      },
      error: (err: unknown) => {
        this.confirmerSuppression.set(false);
        this.toast.erreur(lireErreur(err).message);
      },
    });
  }

  /** Le reçu n'existe que si des frais ont été payés ; pendant l'attente de paiement, le composant de paiement s'en charge. */
  private chargerPaiement(d: DemandeDetail): void {
    if (d.montant <= 0 || d.statut === 'BROUILLON' || d.statut === 'PAIEMENT_ATTENTE') {
      return;
    }
    this.api.paiement(d.id).pipe(catchError(() => of(null)), takeUntilDestroyed(this.destroyRef)).subscribe((p) => this.paiement.set(p));
  }
}
