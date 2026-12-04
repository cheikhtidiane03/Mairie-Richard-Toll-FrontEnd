import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { DemandeDetail, Paiement } from '../../core/models/demande.models';
import { AccueilService } from '../../core/services/accueil.service';
import { CitoyenCourantService } from '../../core/services/citoyen-courant.service';
import { DemandeService } from '../../core/services/demande.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';
import { MaillonFil, PageHeroComponent } from '../../shared/page-hero.component';
import { StatutBadgeComponent } from '../../shared/statut-badge.component';
import { DemandeFormulaireComponent } from '../demande/demande-formulaire.component';
import { DemandeResumeComponent } from '../demande/demande-resume.component';
import { DemandeSuiviComponent } from '../demande/demande-suivi.component';
import { EncaissementComponent } from './encaissement.component';

/** Une demande suivie depuis le guichet : saisie à la place du citoyen, encaissement, reçu, remise du document. */
@Component({
  selector: 'app-demande-accueil',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink, DatePipe, MatIconModule, FcfaPipe, PageHeroComponent, StatutBadgeComponent, DemandeFormulaireComponent,
    DemandeResumeComponent, DemandeSuiviComponent, EncaissementComponent,
  ],
  template: `
    <app-page-hero titre="Demande au guichet" [fil]="fil()" />
    <div class="container page">
      @if (chargement()) {
        <div class="spinner" role="status" aria-label="Chargement"></div>
      } @else if (erreur()) {
        <p class="alert alert-error">{{ erreur() }}</p>
        <a class="btn btn-outline" routerLink="/accueil">Retour au guichet</a>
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
                  <h3>Saisie de la demande avec le citoyen</h3>
                  <app-demande-formulaire [demande]="d" [mode]="'brouillon'" [espace]="'accueil'" (demandeChange)="demande.set($event)" (terminee)="apresEnvoi($event)" />
                </section>
              }
              @case ('PAIEMENT_ATTENTE') {
                <app-encaissement [demande]="d" (encaisse)="apresEncaissement($event)" />
              }
              @case ('COMPLEMENT_REQUIS') {
                @if (d.complement; as c) {
                  <section class="card complement">
                    <h3><mat-icon>upload_file</mat-icon> La mairie demande des éléments complémentaires</h3>
                    <p class="message">{{ c.message }}</p>
                    <small class="muted">Demandé le {{ c.dateDemande | date: 'dd/MM/yyyy' }}</small>
                  </section>
                }
                <section class="card">
                  <app-demande-formulaire [demande]="d" [mode]="'complement'" [espace]="'accueil'" (demandeChange)="demande.set($event)" (terminee)="apresComplement()" />
                </section>
              }
              @case ('VALIDEE') {
                <section class="card validee">
                  <h3><mat-icon>verified</mat-icon> Demande validée : document à remettre</h3>
                  @if (d.documentFinal; as doc) {
                    <p>Document : <strong>{{ doc.nomFichier }}</strong></p>
                    <button type="button" class="btn btn-primary" (click)="telechargerDocument(doc.nomFichier)"><mat-icon>print</mat-icon> Télécharger le document à remettre</button>
                  } @else {
                    <p class="muted">Le document n'est pas encore disponible.</p>
                  }
                </section>
              }
              @case ('REJETEE') {
                <section class="card rejetee">
                  <h3><mat-icon>cancel</mat-icon> Demande rejetée</h3>
                  @if (d.motifRejet) { <p><strong>Motif à communiquer au citoyen :</strong> {{ d.motifRejet }}</p> }
                </section>
              }
              @default {
                <section class="card">
                  <h3><mat-icon>hourglass_top</mat-icon> En cours de traitement</h3>
                  <p class="muted">Un agent de la mairie examine la demande. Retrouvez-la plus tard avec son numéro : <strong>{{ d.id }}</strong>.</p>
                </section>
              }
            }

            @if (d.statut !== 'BROUILLON') {
              <section class="card">
                <h3>Informations déposées</h3>
                <app-demande-resume [demandeId]="d.id" [champs]="d.champs" [espace]="'accueil'" />
              </section>
            }
          </div>

          <aside class="lateral">
            <section class="card"><h3>Suivi</h3><app-demande-suivi [demande]="d" /></section>
            <section class="card">
              <h3>Dossier</h3>
              @if (citoyen(); as c) {
                <p class="ligne"><mat-icon>person</mat-icon> {{ c.prenom }} {{ c.nom }}</p>
                @if (c.telephone) { <p class="ligne"><mat-icon>call</mat-icon> {{ c.telephone }}</p> }
              }
              <p class="ligne"><mat-icon>payments</mat-icon> Frais : {{ d.montant | fcfa }}</p>
              @if (d.delaiLegal) { <p class="ligne"><mat-icon>schedule</mat-icon> Délai légal : {{ d.delaiLegal }} jour(s)</p> }
              @if (peutRecu()) {
                <button type="button" class="btn btn-outline btn-block" (click)="telechargerRecu()"><mat-icon>receipt_long</mat-icon> Reçu de paiement (PDF)</button>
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
    .ligne { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; }
    .actions { display: flex; gap: 10px; }
    .danger { color: var(--c-red); border-color: var(--c-red); margin-top: 8px; }
    @media (max-width: 960px) { .colonnes { grid-template-columns: 1fr; } .lateral { order: -1; } }
  `],
})
export class DemandeAccueilComponent {
  private readonly demandes = inject(DemandeService);
  private readonly accueil = inject(AccueilService);
  private readonly courant = inject(CitoyenCourantService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly id = Number(this.route.snapshot.paramMap.get('id'));
  private readonly citoyenId = Number(this.route.snapshot.queryParamMap.get('citoyen')) || null;

  protected readonly demande = signal<DemandeDetail | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);
  protected readonly confirmerSuppression = signal(false);

  protected readonly citoyen = computed(() => {
    const c = this.courant.courant();
    return c && this.citoyenId === c.id ? c : null;
  });
  /** Le reçu existe dès que des frais ont été réglés (la demande a quitté l'attente de paiement). */
  protected readonly peutRecu = computed(() => {
    const d = this.demande();
    return !!d && d.montant > 0 && d.statut !== 'BROUILLON' && d.statut !== 'PAIEMENT_ATTENTE';
  });
  protected readonly fil = computed<MaillonFil[]>(() =>
    this.citoyenId
      ? [{ label: 'Citoyens', lien: '/accueil/citoyens' }, { label: 'Dossier du citoyen', lien: '/accueil/citoyens/' + this.citoyenId }, { label: 'Demande n° ' + this.id }]
      : [{ label: 'Guichet', lien: '/accueil' }, { label: 'Demande n° ' + this.id }],
  );

  constructor() {
    this.charger(true);
  }

  protected apresEnvoi(d: DemandeDetail): void {
    this.demande.set(d);
    this.toast.succes(d.statut === 'PAIEMENT_ATTENTE' ? 'Demande envoyée : encaissez maintenant les frais.' : 'Demande envoyée à la mairie.');
  }

  protected apresComplement(): void {
    this.toast.succes('Complément transmis à la mairie.');
    this.charger(false);
  }

  protected apresEncaissement(p: Paiement): void {
    this.toast.succes(`Paiement encaissé${p.numeroRecu ? ' : reçu n° ' + p.numeroRecu : ''}.`);
    this.charger(false);
  }

  protected telechargerRecu(): void {
    this.accueil.telechargerRecu(this.id);
  }

  protected telechargerDocument(nom: string): void {
    this.accueil.telechargerDocument(this.id, nom);
  }

  protected supprimer(): void {
    this.demandes.supprimer(this.id, 'accueil').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.toast.succes('Brouillon supprimé.');
        void this.router.navigateByUrl(this.citoyenId ? '/accueil/citoyens/' + this.citoyenId : '/accueil');
      },
      error: (err: unknown) => {
        this.confirmerSuppression.set(false);
        this.toast.erreur(lireErreur(err).message);
      },
    });
  }

  private charger(initial: boolean): void {
    this.demandes.consulter(this.id, 'accueil').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => {
        this.demande.set(d);
        this.erreur.set(null);
        this.chargement.set(false);
      },
      error: (err: unknown) => {
        if (initial || !this.demande()) {
          this.erreur.set(lireErreur(err).message);
        }
        this.chargement.set(false);
      },
    });
  }
}
