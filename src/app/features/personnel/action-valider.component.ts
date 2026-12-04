import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { DemandeAgentDetail } from '../../core/models/personnel.models';
import { PersonnelService } from '../../core/services/personnel.service';
import { lireErreur } from '../../core/util/api-error';
import { formaterTaille } from '../../core/util/fichiers';

const TAILLE_MAX = 5 * 1024 * 1024;

/** Validation d'une demande : dépôt du document final (PDF) remis au citoyen. */
@Component({
  selector: 'app-action-valider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="action">
      <h4>Valider la demande</h4>
      <p class="muted">Déposez le document final au format PDF (5 Mo au maximum). Le citoyen sera notifié et pourra le télécharger.</p>
      @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }

      <input #f type="file" class="sr-only" id="document-final" accept=".pdf,application/pdf" (change)="choisir(f)" />
      <label class="btn btn-outline" for="document-final"><mat-icon>upload_file</mat-icon> {{ fichier() ? 'Changer le fichier' : 'Choisir le PDF' }}</label>
      @if (fichier(); as fi) {
        <p class="choisi"><mat-icon>description</mat-icon> {{ fi.name }} <small class="muted">({{ taille(fi.size) }})</small></p>
      }

      <div class="actions">
        <button type="button" class="btn btn-primary" (click)="valider()" [disabled]="!fichier() || enCours()">Valider la demande</button>
        <button type="button" class="btn btn-outline" (click)="annulee.emit()">Annuler</button>
      </div>
    </div>
  `,
  styles: [`
    h4 { margin: 0 0 8px; font-size: 1.1rem; }
    .choisi { display: flex; align-items: center; gap: 8px; margin: 12px 0 0; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
  `],
})
export class ActionValiderComponent {
  readonly demande = input.required<DemandeAgentDetail>();
  readonly modifiee = output<DemandeAgentDetail>();
  readonly annulee = output<void>();

  private readonly api = inject(PersonnelService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly fichier = signal<File | null>(null);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly taille = formaterTaille;

  protected choisir(entree: HTMLInputElement): void {
    const f = entree.files?.item(0) ?? null;
    entree.value = '';
    if (!f) {
      return;
    }
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      this.erreur.set('Le document final doit être un fichier PDF.');
    } else if (f.size === 0 || f.size > TAILLE_MAX) {
      this.erreur.set(f.size === 0 ? 'Le fichier est vide.' : 'Fichier trop volumineux : 5 Mo au maximum.');
    } else {
      this.erreur.set(null);
      this.fichier.set(f);
    }
  }

  protected valider(): void {
    const f = this.fichier();
    if (!f || this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.api.valider(this.demande().id, f).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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
