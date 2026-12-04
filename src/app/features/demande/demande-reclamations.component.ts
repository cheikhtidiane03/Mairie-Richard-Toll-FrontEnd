import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Reclamation } from '../../core/models/demande.models';
import { ReclamationService } from '../../core/services/reclamation.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';
import { CLASSES_RECLAMATION, LIBELLES_RECLAMATION } from '../../shared/statut-reclamation';

/** Réclamations déposées sur cette demande, et formulaire pour en déposer une. */
@Component({
  selector: 'app-demande-reclamations',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="card">
      <h3>Réclamation</h3>
      @for (r of reclamations(); track r.id) {
        <article class="reclamation">
          <p class="tete"><strong>{{ r.objet }}</strong><span class="badge" [class]="classe[r.statut]">{{ libelle[r.statut] }}</span></p>
          <p class="muted petit">Déposée le {{ r.dateCreation | date: 'dd/MM/yyyy' }}</p>
          <p class="texte">{{ r.description }}</p>
          @if (r.reponse) {
            <div class="reponse"><strong>Réponse de la mairie</strong><p>{{ r.reponse }}</p></div>
          }
        </article>
      }

      @if (!ouvert()) {
        @if (enCours()) {
          <p class="muted">Une réclamation est en cours d'examen pour cette demande.</p>
        } @else {
          <p class="muted">Un retard anormal, une erreur ? Vous pouvez saisir la mairie : une personne autre que l'agent en charge examinera votre réclamation.</p>
          <button type="button" class="btn btn-outline" (click)="ouvert.set(true)">Déposer une réclamation</button>
        }
      } @else {
        @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }
        <form [formGroup]="form" (submit)="deposer($event)" novalidate>
          <div class="field">
            <label for="objet">Objet <span class="req">*</span></label>
            <input id="objet" class="input" formControlName="objet" maxlength="150" placeholder="Ex : délai de traitement dépassé" />
          </div>
          <div class="field">
            <label for="description">Description <span class="req">*</span></label>
            <textarea id="description" class="input" rows="4" maxlength="2000" formControlName="description" placeholder="Expliquez la situation (10 caractères minimum)"></textarea>
          </div>
          <div class="actions">
            <button type="submit" class="btn btn-primary" [disabled]="envoi() || form.invalid">Envoyer la réclamation</button>
            <button type="button" class="btn btn-outline" (click)="ouvert.set(false)">Annuler</button>
          </div>
        </form>
      }
    </section>
  `,
  styles: [`
    .reclamation { margin-bottom: 16px; padding: 14px 16px; border: 1px solid var(--c-line); border-radius: 14px; }
    .tete { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0; }
    .petit { margin: 2px 0 8px; font-size: .85rem; }
    .texte { white-space: pre-wrap; }
    .reponse { padding: 10px 14px; border-radius: 12px; background: var(--c-mint); }
    .reponse p { margin: 4px 0 0; white-space: pre-wrap; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
  `],
})
export class DemandeReclamationsComponent implements OnInit {
  readonly demandeId = input.required<number>();

  private readonly api = inject(ReclamationService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly libelle = LIBELLES_RECLAMATION;
  protected readonly classe = CLASSES_RECLAMATION;
  protected readonly reclamations = signal<Reclamation[]>([]);
  protected readonly ouvert = signal(false);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly enCours = computed(() => this.reclamations().some((r) => r.statut === 'OUVERTE' || r.statut === 'EN_COURS'));

  protected readonly form = inject(FormBuilder).nonNullable.group({
    objet: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]],
  });

  ngOnInit(): void {
    this.api.lister(null, 0, 100).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (p) => this.reclamations.set(p.contenu.filter((r) => r.demandeId === this.demandeId())),
      error: () => undefined,
    });
  }

  protected deposer(event: Event): void {
    event.preventDefault();
    if (this.form.invalid || this.envoi()) {
      return;
    }
    const { objet, description } = this.form.getRawValue();
    this.envoi.set(true);
    this.erreur.set(null);
    this.api.deposer(this.demandeId(), objet.trim(), description.trim()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.envoi.set(false);
        this.reclamations.update((liste) => [r, ...liste]);
        this.form.reset({ objet: '', description: '' });
        this.ouvert.set(false);
        this.toast.succes('Votre réclamation a été transmise à la mairie.');
      },
      error: (err: unknown) => {
        this.envoi.set(false);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }
}
