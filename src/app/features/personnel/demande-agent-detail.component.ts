import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { DemandeAgentDetail } from '../../core/models/personnel.models';
import { PersonnelService } from '../../core/services/personnel.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';
import { MaillonFil, PageHeroComponent } from '../../shared/page-hero.component';
import { StatutBadgeComponent } from '../../shared/statut-badge.component';
import { DemandeMessagerieComponent } from '../demande/demande-messagerie.component';
import { DemandeResumeComponent } from '../demande/demande-resume.component';
import { DemandeSuiviComponent } from '../demande/demande-suivi.component';
import { ActionAffecterComponent } from './action-affecter.component';
import { ActionComplementComponent } from './action-complement.component';
import { ActionRejeterComponent } from './action-rejeter.component';
import { ActionValiderComponent } from './action-valider.component';

type Action = 'valider' | 'complement' | 'rejeter' | 'affecter';

/** Dossier d'une demande côté personnel : informations, actions possibles, échanges. */
@Component({
  selector: 'app-demande-agent-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink, DatePipe, MatIconModule, FcfaPipe, PageHeroComponent, StatutBadgeComponent, DemandeResumeComponent, DemandeSuiviComponent,
    DemandeMessagerieComponent, ActionValiderComponent, ActionComplementComponent, ActionRejeterComponent, ActionAffecterComponent,
  ],
  template: `
    <app-page-hero titre="Dossier de la demande" [fil]="fil()" />
    <div class="container page">
      @if (chargement()) {
        <div class="spinner" role="status" aria-label="Chargement"></div>
      } @else if (erreur()) {
        <p class="alert alert-error">{{ erreur() }}</p>
        <a class="btn btn-outline" routerLink="/agent/demandes">Retour aux demandes</a>
      } @else if (demande(); as d) {
        <div class="entete">
          <div>
            <h2>{{ d.serviceNom }}</h2>
            <p class="muted">
              Demande n° {{ d.id }}@if (d.categorie) { · {{ d.categorie }} }
              @if (d.dateSoumission) { · soumise le {{ d.dateSoumission | date: 'dd/MM/yyyy' }} }
            </p>
          </div>
          <app-statut-badge [statut]="d.statut" />
        </div>

        <div class="colonnes">
          <div class="principal">
            <section class="card">
              <h3>Traitement</h3>
              <p class="agent">
                <mat-icon>person</mat-icon>
                @if (d.agent; as a) { Agent en charge : <strong>{{ a.prenom }} {{ a.nom }}</strong>@if (estMienne()) { (vous) } }
                @else { <strong>Non affectée</strong> }
              </p>

              @if (d.complement && d.statut === 'COMPLEMENT_REQUIS') {
                <div class="alert alert-info"><strong>En attente du citoyen.</strong> Complément demandé le {{ d.complement.dateDemande | date: 'dd/MM/yyyy' }} :
                  <span class="citation">{{ d.complement.message }}</span></div>
              }
              @if (d.statut === 'REJETEE') {
                <div class="alert alert-error"><strong>Demande rejetée.</strong> {{ d.motifRejet }}
                  @if (d.remboursementRequis) { <br /><strong>Remboursement à prévoir</strong> : les frais avaient été payés. }</div>
              }
              @if (d.statut === 'VALIDEE') {
                <div class="alert alert-success"><strong>Demande validée.</strong>
                  @if (d.documentFinal; as doc) {
                    Document remis : {{ doc.nomFichier }}
                    <button type="button" class="lien-telecharger" (click)="telechargerDocument(doc.nomFichier)"><mat-icon>download</mat-icon> Télécharger</button>
                  }</div>
              }
              @if (d.statut === 'PAIEMENT_ATTENTE') {
                <p class="alert alert-info">Le citoyen n'a pas encore réglé les frais : la demande n'est pas encore traitable.</p>
              }
              @if (d.statut === 'EN_TRAITEMENT' && !d.agent && !estChef()) {
                <p class="muted">Prenez la demande en charge pour pouvoir la traiter.</p>
              }

              @if (action() === null) {
                <div class="boutons">
                  @if (peutPrendre()) {
                    <button type="button" class="btn btn-primary" (click)="prendreEnCharge()" [disabled]="enCours()"><mat-icon>assignment_ind</mat-icon> Prendre en charge</button>
                  }
                  @if (peutValider()) { <button type="button" class="btn btn-primary" (click)="action.set('valider')"><mat-icon>task_alt</mat-icon> Valider</button> }
                  @if (peutComplement()) { <button type="button" class="btn btn-outline" (click)="action.set('complement')"><mat-icon>upload_file</mat-icon> Demander un complément</button> }
                  @if (peutRejeter()) { <button type="button" class="btn btn-outline rouge" (click)="action.set('rejeter')"><mat-icon>cancel</mat-icon> Rejeter</button> }
                  @if (peutAffecter()) { <button type="button" class="btn btn-outline" (click)="action.set('affecter')"><mat-icon>swap_horiz</mat-icon> {{ d.agent ? 'Réaffecter' : 'Affecter' }}</button> }
                </div>
              } @else {
                @switch (action()) {
                  @case ('valider') { <app-action-valider [demande]="d" (modifiee)="apres($event, 'Demande validée.')" (annulee)="action.set(null)" /> }
                  @case ('complement') { <app-action-complement [demande]="d" (modifiee)="apres($event, 'Demande de complément envoyée au citoyen.')" (annulee)="action.set(null)" /> }
                  @case ('rejeter') { <app-action-rejeter [demande]="d" (modifiee)="apres($event, 'Demande rejetée.')" (annulee)="action.set(null)" /> }
                  @case ('affecter') { <app-action-affecter [demande]="d" (modifiee)="apres($event, 'Affectation enregistrée.')" (annulee)="action.set(null)" /> }
                }
              }
            </section>

            <section class="card">
              <h3>Informations et pièces du citoyen</h3>
              <app-demande-resume [demandeId]="d.id" [champs]="d.champs" [espace]="'agent'" />
            </section>

            @if (d.statut !== 'PAIEMENT_ATTENTE') {
              <app-demande-messagerie [demandeId]="d.id" [espace]="'agent'" [ouverte]="messagerieOuverte()" />
            }
          </div>

          <aside class="lateral">
            <section class="card"><h3>Suivi</h3><app-demande-suivi [demande]="d" [paiement]="d.paiement" /></section>
            <section class="card">
              <h3>Citoyen</h3>
              <p class="ligne"><mat-icon>person</mat-icon> {{ d.citoyen.prenom }} {{ d.citoyen.nom }}</p>
              <p class="ligne"><mat-icon>mail</mat-icon> <a [href]="'mailto:' + d.citoyen.email">{{ d.citoyen.email }}</a></p>
              @if (d.citoyen.telephone) { <p class="ligne"><mat-icon>call</mat-icon> <a [href]="'tel:' + d.citoyen.telephone">{{ d.citoyen.telephone }}</a></p> }
            </section>
            <section class="card">
              <h3>Frais</h3>
              <p class="ligne"><mat-icon>payments</mat-icon> {{ d.montant | fcfa }}</p>
              @if (d.paiement; as p) {
                <p class="ligne"><mat-icon>receipt_long</mat-icon>
                  {{ p.statut === 'REUSSI' ? 'Payé' : 'Paiement ' + p.statut.toLowerCase().replace('_', ' ') }}
                  ({{ p.moyen === 'ESPECES' ? 'espèces' : p.moyen === 'WAVE' ? 'Wave' : 'Orange Money' }})</p>
                @if (p.numeroRecu) { <p class="muted petit">Reçu n° {{ p.numeroRecu }}</p> }
              } @else if (d.montant > 0) {
                <p class="muted petit">Aucun paiement enregistré.</p>
              }
              @if (d.delaiLegal) { <p class="ligne"><mat-icon>schedule</mat-icon> Délai légal : {{ d.delaiLegal }} jour(s)</p> }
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
    .card h3 { font-size: 1.2rem; }
    .agent { display: flex; align-items: center; gap: 8px; margin: 0 0 14px; }
    .citation { display: block; margin-top: 4px; white-space: pre-wrap; }
    .boutons { display: flex; flex-wrap: wrap; gap: 10px; }
    .btn-outline.rouge { color: var(--c-red); border-color: var(--c-red); }
    .btn-outline.rouge:hover { background: var(--c-red-soft); }
    .ligne { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; word-break: break-word; }
    .petit { margin: -4px 0 8px 32px; font-size: .88rem; }
    .lien-telecharger { display: inline-flex; align-items: center; gap: 4px; margin-left: 8px; padding: 0; border: 0; background: none; color: var(--c-accent-text); font: inherit; font-weight: 600; text-decoration: underline; cursor: pointer; }
    @media (max-width: 960px) { .colonnes { grid-template-columns: 1fr; } .lateral { order: -1; } }
  `],
})
export class DemandeAgentDetailComponent {
  private readonly api = inject(PersonnelService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly demande = signal<DemandeAgentDetail | null>(null);
  protected readonly chargement = signal(true);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly action = signal<Action | null>(null);

  protected readonly estChef = computed(() => this.auth.role() === 'CHEF_SERVICE');
  protected readonly estMienne = computed(() => {
    const d = this.demande();
    const u = this.auth.user();
    return !!d && !!u && d.agent?.id === u.id;
  });
  private readonly peutAgir = computed(() => this.estChef() || this.estMienne());
  private readonly enTraitement = computed(() => this.demande()?.statut === 'EN_TRAITEMENT');

  protected readonly peutPrendre = computed(() => this.enTraitement() && !this.demande()?.agent);
  protected readonly peutValider = computed(() => this.enTraitement() && this.peutAgir());
  protected readonly peutComplement = this.peutValider;
  protected readonly peutRejeter = computed(() => {
    const d = this.demande();
    return !!d && (d.statut === 'EN_TRAITEMENT' || d.statut === 'COMPLEMENT_REQUIS') && this.peutAgir();
  });
  protected readonly peutAffecter = computed(() => {
    const d = this.demande();
    return this.estChef() && !!d && (d.statut === 'EN_TRAITEMENT' || d.statut === 'COMPLEMENT_REQUIS');
  });
  protected readonly messagerieOuverte = computed(() => {
    const s = this.demande()?.statut;
    return s === 'EN_TRAITEMENT' || s === 'COMPLEMENT_REQUIS';
  });
  protected readonly fil = computed<MaillonFil[]>(() => [
    { label: 'Demandes', lien: '/agent/demandes' },
    { label: 'Demande n° ' + this.id },
  ]);

  constructor() {
    this.api.consulter(this.id).pipe(takeUntilDestroyed()).subscribe({
      next: (d) => {
        this.demande.set(d);
        this.chargement.set(false);
      },
      error: (err: unknown) => {
        this.erreur.set(lireErreur(err).message);
        this.chargement.set(false);
      },
    });
  }

  protected prendreEnCharge(): void {
    this.enCours.set(true);
    this.api.prendreEnCharge(this.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => {
        this.enCours.set(false);
        this.apres(d, 'Demande prise en charge.');
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.toast.erreur(lireErreur(err).message);
      },
    });
  }

  /** Après une action réussie : le serveur renvoie le dossier à jour. */
  protected apres(d: DemandeAgentDetail, message: string): void {
    this.demande.set(d);
    this.action.set(null);
    this.toast.succes(message);
  }

  protected telechargerDocument(nom: string): void {
    this.api.telechargerDocument(this.id, nom);
  }
}
