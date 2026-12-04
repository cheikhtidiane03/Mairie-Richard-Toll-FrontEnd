import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ReclamationAgent } from '../../core/models/personnel.models';
import { ReclamationPersonnelService } from '../../core/services/reclamation-personnel.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { CLASSES_RECLAMATION, LIBELLES_RECLAMATION } from '../../shared/statut-reclamation';

/** Une réclamation avec ses actions : prise en charge puis réponse (fondée ou non). */
@Component({
  selector: 'app-reclamation-agent-carte',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  template: `
    <article class="card">
      <p class="tete"><strong>{{ reclamation().objet }}</strong><span class="badge" [class]="classe[reclamation().statut]">{{ libelle[reclamation().statut] }}</span></p>
      <p class="muted petit">
        Demande <a [routerLink]="['/agent/demandes', reclamation().demandeId]">n° {{ reclamation().demandeId }} · {{ reclamation().serviceNom }}</a>
        · déposée le {{ reclamation().dateCreation | date: 'dd/MM/yyyy' }}
      </p>
      <p class="petit">
        Citoyen : <strong>{{ reclamation().citoyen.prenom }} {{ reclamation().citoyen.nom }}</strong>
        · agent de la demande : <strong>{{ reclamation().agentDeLaDemande ?? 'non affectée' }}</strong>
        @if (reclamation().traitePar) { · traitée par <strong>{{ reclamation().traitePar }}</strong> }
      </p>
      <p class="texte">{{ reclamation().description }}</p>

      @if (reclamation().reponse) {
        <div class="reponse"><strong>Réponse</strong>
          @if (reclamation().dateReponse) { <small class="muted"> · le {{ reclamation().dateReponse | date: 'dd/MM/yyyy' }}</small> }
          <p>{{ reclamation().reponse }}</p></div>
      }

      @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }

      @if (reclamation().statut === 'OUVERTE') {
        <button type="button" class="btn btn-primary" (click)="prendreEnCharge()" [disabled]="enCours()">Prendre en charge</button>
        <p class="muted aide">Vous ne pouvez pas traiter une réclamation sur une demande dont vous êtes l'agent : le serveur le refusera.</p>
      } @else if (reclamation().statut === 'EN_COURS') {
        @if (!repondre()) {
          <button type="button" class="btn btn-primary" (click)="repondre.set(true)">Répondre</button>
        } @else {
          <form (submit)="envoyer($event)" novalidate>
            <div class="field">
              <label for="reponse-{{ reclamation().id }}">Réponse au citoyen <span class="req">*</span></label>
              <textarea [id]="'reponse-' + reclamation().id" class="input" rows="4" maxlength="2000" [formControl]="reponse"
                        placeholder="Expliquez la suite donnée à la réclamation (10 caractères minimum)"></textarea>
            </div>
            <fieldset class="choix">
              <legend>La réclamation est-elle fondée ?</legend>
              <label><input type="radio" name="fondee-{{ reclamation().id }}" [checked]="fondee() === true" (change)="fondee.set(true)" /> Oui, fondée (traitée)</label>
              <label><input type="radio" name="fondee-{{ reclamation().id }}" [checked]="fondee() === false" (change)="fondee.set(false)" /> Non, non retenue</label>
            </fieldset>
            <div class="actions">
              <button type="submit" class="btn btn-primary" [disabled]="reponse.invalid || fondee() === null || enCours()">Envoyer la réponse</button>
              <button type="button" class="btn btn-outline" (click)="repondre.set(false)">Annuler</button>
            </div>
          </form>
        }
      }
    </article>
  `,
  styles: [`
    .tete { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0; }
    .petit { margin: 2px 0 8px; font-size: .92rem; }
    .texte { white-space: pre-wrap; }
    .reponse { margin-bottom: 14px; padding: 10px 14px; border-radius: 12px; background: var(--c-mint); }
    .reponse p { margin: 4px 0 0; white-space: pre-wrap; }
    .aide { margin: 8px 0 0; font-size: .88rem; }
    .choix { margin: 0 0 14px; padding: 8px 14px; border: 1px solid var(--c-line); border-radius: 12px; }
    .choix label { display: block; padding: 3px 0; cursor: pointer; }
    .choix input { accent-color: var(--c-green); margin-right: 8px; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
  `],
})
export class ReclamationAgentCarteComponent {
  readonly reclamation = input.required<ReclamationAgent>();
  readonly modifiee = output<ReclamationAgent>();

  private readonly api = inject(ReclamationPersonnelService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly libelle = LIBELLES_RECLAMATION;
  protected readonly classe = CLASSES_RECLAMATION;
  protected readonly repondre = signal(false);
  protected readonly fondee = signal<boolean | null>(null);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly reponse = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(10), Validators.maxLength(2000)] });

  protected prendreEnCharge(): void {
    this.enCours.set(true);
    this.erreur.set(null);
    this.api.prendreEnCharge(this.reclamation().id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.enCours.set(false);
        this.toast.succes('Réclamation prise en charge.');
        this.modifiee.emit(r);
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }

  protected envoyer(event: Event): void {
    event.preventDefault();
    const fondee = this.fondee();
    if (this.reponse.invalid || fondee === null || this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.api.repondre(this.reclamation().id, this.reponse.value.trim(), fondee).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.enCours.set(false);
        this.repondre.set(false);
        this.toast.succes('Réponse envoyée au citoyen.');
        this.modifiee.emit(r);
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }
}
