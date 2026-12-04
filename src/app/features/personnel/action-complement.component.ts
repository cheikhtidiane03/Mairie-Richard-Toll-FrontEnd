import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { DemandeAgentDetail } from '../../core/models/personnel.models';
import { PersonnelService } from '../../core/services/personnel.service';
import { lireErreur } from '../../core/util/api-error';

/** Demande de complément : message au citoyen, éléments à rouvrir, nouvelles pièces à fournir. */
@Component({
  selector: 'app-action-complement',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <form class="action" (submit)="envoyer($event)" novalidate>
      <h4>Demander un complément au citoyen</h4>
      @if (erreurs().length > 0) {
        <div class="alert alert-error" role="alert"><ul>@for (m of erreurs(); track m) { <li>{{ m }}</li> }</ul></div>
      }
      <div class="field">
        <label for="msg-compl">Message au citoyen <span class="req">*</span></label>
        <textarea id="msg-compl" class="input" rows="4" maxlength="1000" [formControl]="message"
                  placeholder="Expliquez ce qui manque ou doit être corrigé (10 caractères minimum)"></textarea>
      </div>

      @if (demande().champs.length > 0) {
        <fieldset class="field groupe">
          <legend>Éléments à rouvrir (facultatif)</legend>
          @for (c of demande().champs; track c.cle) {
            <label class="case">
              <input type="checkbox" [checked]="estChoisi(c.cle)" (change)="basculer(c.cle)" />
              <span>{{ c.libelle }} <small class="muted">({{ c.type === 'FICHIER' ? 'pièce' : 'champ' }})</small></span>
            </label>
          }
        </fieldset>
      }

      <div class="field">
        <label for="nouvelle-piece">Nouvelles pièces à demander (facultatif, 5 au maximum)</label>
        <div class="ajout">
          <input id="nouvelle-piece" class="input" maxlength="150" [formControl]="nouvellePiece"
                 placeholder="Ex : justificatif de domicile récent" (keydown.enter)="ajouterPiece($event)" />
          <button type="button" class="btn btn-outline btn-sm" (click)="ajouterPiece()" [disabled]="nouvelles().length >= 5">Ajouter</button>
        </div>
        @if (nouvelles().length > 0) {
          <ul class="pieces">
            @for (p of nouvelles(); track p) {
              <li>{{ p }} <button type="button" class="lien" (click)="retirerPiece(p)">Retirer</button></li>
            }
          </ul>
        }
      </div>

      <div class="actions">
        <button type="submit" class="btn btn-primary" [disabled]="enCours() || message.invalid">Envoyer la demande de complément</button>
        <button type="button" class="btn btn-outline" (click)="annulee.emit()">Annuler</button>
      </div>
    </form>
  `,
  styles: [`
    h4 { margin: 0 0 12px; font-size: 1.1rem; }
    .groupe { padding: 10px 14px; border: 1px solid var(--c-line); border-radius: 12px; }
    legend { padding: 0 6px; color: var(--c-muted); }
    .case { display: flex; align-items: flex-start; gap: 10px; padding: 4px 0; cursor: pointer; }
    .case input { width: 18px; height: 18px; margin-top: 3px; accent-color: var(--c-green); }
    .ajout { display: flex; gap: 8px; }
    .pieces { margin: 8px 0 0; padding-left: 20px; }
    .lien { padding: 0 0 0 8px; border: 0; background: none; color: var(--c-red); font: inherit; text-decoration: underline; cursor: pointer; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
  `],
})
export class ActionComplementComponent {
  readonly demande = input.required<DemandeAgentDetail>();
  readonly modifiee = output<DemandeAgentDetail>();
  readonly annulee = output<void>();

  private readonly api = inject(PersonnelService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly message = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(10), Validators.maxLength(1000)] });
  protected readonly nouvellePiece = new FormControl('', { nonNullable: true });
  protected readonly choisis = signal<string[]>([]);
  protected readonly nouvelles = signal<string[]>([]);
  protected readonly enCours = signal(false);
  protected readonly erreurs = signal<string[]>([]);

  protected estChoisi(cle: string): boolean {
    return this.choisis().includes(cle);
  }

  protected basculer(cle: string): void {
    this.choisis.update((l) => (l.includes(cle) ? l.filter((c) => c !== cle) : [...l, cle]));
  }

  protected ajouterPiece(event?: Event): void {
    event?.preventDefault();
    const libelle = this.nouvellePiece.value.trim();
    if (libelle.length < 3 || this.nouvelles().length >= 5 || this.nouvelles().includes(libelle)) {
      return;
    }
    this.nouvelles.update((l) => [...l, libelle]);
    this.nouvellePiece.reset('');
  }

  protected retirerPiece(libelle: string): void {
    this.nouvelles.update((l) => l.filter((p) => p !== libelle));
  }

  protected envoyer(event: Event): void {
    event.preventDefault();
    if (this.message.invalid || this.enCours()) {
      return;
    }
    this.enCours.set(true);
    this.erreurs.set([]);
    this.api
      .demanderComplement(this.demande().id, { message: this.message.value.trim(), champsARouvrir: this.choisis(), nouvellesPieces: this.nouvelles() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => {
          this.enCours.set(false);
          this.modifiee.emit(d);
        },
        error: (err: unknown) => {
          this.enCours.set(false);
          const e = lireErreur(err);
          this.erreurs.set([e.message, ...e.details]);
        },
      });
  }
}
