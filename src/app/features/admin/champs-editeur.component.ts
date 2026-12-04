import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { forkJoin } from 'rxjs';
import { ChampRequete } from '../../core/models/admin.models';
import { ChampFormulaire, TypeChamp } from '../../core/models/api.models';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';

const LIBELLES_TYPE: Record<TypeChamp, string> = {
  TEXTE: 'Texte court', TEXTE_LONG: 'Texte long', NOMBRE: 'Nombre', DATE: 'Date', LISTE: 'Liste de choix', FICHIER: 'Pièce jointe (fichier)',
};

/** Conception du formulaire d'un service : champs, ordre, pièces à fournir. */
@Component({
  selector: 'app-champs-editeur',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule],
  template: `
    <div class="entete">
      <h3>Formulaire de la démarche</h3>
      <button type="button" class="btn btn-primary btn-sm" (click)="ajouter()" [disabled]="edition() !== null"><mat-icon>add</mat-icon> Ajouter un champ</button>
    </div>
    <p class="muted">Ces champs sont présentés au citoyen. Les champs de type « pièce jointe » forment la liste des documents à fournir.
      Les modifications ne s'appliquent qu'aux nouvelles demandes : les demandes déjà déposées gardent leur formulaire d'origine.</p>
    @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }

    @if (edition() !== null) {
      <form class="saisie" [formGroup]="form" (submit)="enregistrer($event)" novalidate>
        <h4>{{ edition() === 'nouveau' ? 'Nouveau champ' : 'Modifier le champ' }}</h4>
        <div class="deux">
          <div class="field">
            <label for="ch-libelle">Libellé <span class="req">*</span></label>
            <input id="ch-libelle" class="input" formControlName="libelle" maxlength="150" placeholder="Ex : Nom du père" />
          </div>
          <div class="field">
            <label for="ch-type">Type</label>
            <select id="ch-type" class="input" formControlName="type">
              @for (t of types; track t) { <option [value]="t">{{ libelleType(t) }}</option> }
            </select>
          </div>
        </div>
        @if (typeCourant() === 'LISTE') {
          <div class="field">
            <label for="ch-options">Choix proposés (un par ligne) <span class="req">*</span></label>
            <textarea id="ch-options" class="input" rows="4" formControlName="options" placeholder="Célibataire&#10;Marié(e)&#10;Divorcé(e)"></textarea>
          </div>
        }
        <div class="field">
          <label for="ch-aide">Aide affichée sous le champ</label>
          <input id="ch-aide" class="input" formControlName="aide" maxlength="255" />
        </div>
        <label class="case"><input type="checkbox" formControlName="obligatoire" /> Champ obligatoire</label>
        <div class="actions">
          <button type="submit" class="btn btn-primary" [disabled]="form.invalid || enCours()">Enregistrer le champ</button>
          <button type="button" class="btn btn-outline" (click)="annuler()">Annuler</button>
        </div>
      </form>
    }

    @if (chargement()) {
      <div class="spinner" role="status" aria-label="Chargement"></div>
    } @else {
      <ol class="champs">
        @for (c of champs(); track c.id; let i = $index) {
          <li [class.actif]="edition() === c.id">
            <span class="position">{{ i + 1 }}</span>
            <span class="infos">
              <strong>{{ c.libelle }}</strong>
              <small class="muted">{{ libelleType(c.type) }} · {{ c.obligatoire ? 'obligatoire' : 'facultatif' }}@if (c.aide) { · {{ c.aide }} }</small>
              @if (c.options.length > 0) { <small class="muted">Choix : {{ c.options.join(', ') }}</small> }
            </span>
            @if (suppression() === c.id) {
              <span class="confirmation">Supprimer ?
                <button type="button" class="btn btn-primary btn-sm" (click)="supprimer(c)" [disabled]="enCours()">Oui</button>
                <button type="button" class="btn btn-outline btn-sm" (click)="suppression.set(null)">Non</button></span>
            } @else {
              <span class="actions-ligne">
                <button type="button" class="icone" (click)="deplacer(i, -1)" [disabled]="i === 0 || enCours()" aria-label="Monter"><mat-icon>arrow_upward</mat-icon></button>
                <button type="button" class="icone" (click)="deplacer(i, 1)" [disabled]="i === champs().length - 1 || enCours()" aria-label="Descendre"><mat-icon>arrow_downward</mat-icon></button>
                <button type="button" class="btn btn-outline btn-sm" (click)="modifier(c)" [disabled]="edition() !== null">Modifier</button>
                <button type="button" class="btn btn-outline btn-sm rouge" (click)="suppression.set(c.id)">Supprimer</button>
              </span>
            }
          </li>
        } @empty {
          <li class="vide">Aucun champ pour l'instant : le citoyen n'aura rien à renseigner.</li>
        }
      </ol>
    }
  `,
  styles: [`
    .entete { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    .entete h3 { margin: 0; font-size: 1.2rem; }
    .saisie { margin: 14px 0 20px; padding: 16px 18px; border: 1px solid var(--c-green); border-radius: 14px; background: var(--c-mint); }
    .saisie h4 { margin: 0 0 12px; }
    .deux { display: grid; grid-template-columns: 2fr 1fr; gap: 0 16px; }
    @media (max-width: 640px) { .deux { grid-template-columns: 1fr; } }
    .case { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; cursor: pointer; }
    .case input { width: 18px; height: 18px; accent-color: var(--c-green); }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .champs { margin: 12px 0 0; padding: 0; list-style: none; }
    .champs li { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 8px; border-top: 1px solid var(--c-line); }
    .champs li.actif { background: var(--c-mint); }
    .position { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--c-surface); font-weight: 600; font-size: .9rem; }
    .infos { flex: 1; min-width: 200px; }
    .infos small { display: block; }
    .actions-ligne { display: flex; align-items: center; gap: 6px; }
    .icone { display: grid; place-items: center; width: 36px; height: 36px; border: 1px solid var(--c-line); border-radius: 10px; background: var(--c-card); cursor: pointer; }
    .icone:disabled { opacity: .4; cursor: not-allowed; }
    .confirmation { display: flex; align-items: center; gap: 8px; }
    .btn-outline.rouge { color: var(--c-red); border-color: var(--c-red); }
    .vide { color: var(--c-muted); }
  `],
})
export class ChampsEditeurComponent implements OnInit {
  readonly serviceId = input.required<number>();

  private readonly api = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly types: TypeChamp[] = ['TEXTE', 'TEXTE_LONG', 'NOMBRE', 'DATE', 'LISTE', 'FICHIER'];
  protected readonly champs = signal<ChampFormulaire[]>([]);
  protected readonly chargement = signal(true);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly edition = signal<number | 'nouveau' | null>(null);
  protected readonly suppression = signal<number | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    libelle: ['', [Validators.required, Validators.maxLength(150)]],
    type: ['TEXTE' as TypeChamp],
    obligatoire: [true],
    aide: ['', [Validators.maxLength(255)]],
    options: [''],
  });
  protected readonly typeCourant = toSignal(this.form.controls.type.valueChanges, { initialValue: 'TEXTE' as TypeChamp });
  private readonly dernierOrdre = computed(() => Math.max(0, ...this.champs().map((c) => c.ordre)));

  ngOnInit(): void {
    this.charger();
  }

  protected libelleType(t: TypeChamp): string {
    return LIBELLES_TYPE[t];
  }

  protected ajouter(): void {
    this.erreur.set(null);
    this.form.reset({ libelle: '', type: 'TEXTE', obligatoire: true, aide: '', options: '' });
    this.edition.set('nouveau');
  }

  protected modifier(c: ChampFormulaire): void {
    this.erreur.set(null);
    this.form.setValue({ libelle: c.libelle, type: c.type, obligatoire: c.obligatoire, aide: c.aide ?? '', options: c.options.join('\n') });
    this.edition.set(c.id);
  }

  protected annuler(): void {
    this.edition.set(null);
  }

  protected enregistrer(event: Event): void {
    event.preventDefault();
    if (this.form.invalid || this.enCours()) {
      return;
    }
    const v = this.form.getRawValue();
    const options = v.type === 'LISTE' ? [...new Set(v.options.split('\n').map((o) => o.trim()).filter((o) => o.length > 0))] : [];
    if (v.type === 'LISTE' && options.length < 2) {
      this.erreur.set('Une liste de choix doit proposer au moins deux options différentes.');
      return;
    }
    const edition = this.edition();
    const existant = typeof edition === 'number' ? this.champs().find((c) => c.id === edition) : undefined;
    const requete: ChampRequete = {
      libelle: v.libelle.trim(), type: v.type, obligatoire: v.obligatoire, aide: v.aide.trim() || null, options,
      ordre: existant ? existant.ordre : this.dernierOrdre() + 1,
    };
    if (existant) { requete.cle = existant.cle; }
    this.enCours.set(true);
    this.erreur.set(null);
    const appel = existant ? this.api.modifierChamp(this.serviceId(), existant.id, requete) : this.api.ajouterChamp(this.serviceId(), requete);
    appel.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.enCours.set(false);
        this.edition.set(null);
        this.toast.succes(existant ? 'Champ modifié.' : 'Champ ajouté.');
        this.charger();
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        const e = lireErreur(err);
        this.erreur.set([e.message, ...e.details].join(' '));
      },
    });
  }

  protected supprimer(c: ChampFormulaire): void {
    this.enCours.set(true);
    this.api.supprimerChamp(this.serviceId(), c.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.enCours.set(false);
        this.suppression.set(null);
        this.toast.succes('Champ supprimé.');
        this.charger();
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.suppression.set(null);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }

  /** Échange deux champs voisins puis renumérote toute la liste (1, 2, 3...) pour éviter les doublons d'ordre. */
  protected deplacer(index: number, sens: -1 | 1): void {
    const liste = [...this.champs()];
    const cible = index + sens;
    if (cible < 0 || cible >= liste.length) {
      return;
    }
    [liste[index], liste[cible]] = [liste[cible], liste[index]];
    const appels = liste
      .map((c, i) => ({ c, ordre: i + 1 }))
      .filter(({ c, ordre }) => c.ordre !== ordre)
      .map(({ c, ordre }) => this.api.modifierChamp(this.serviceId(), c.id, {
        cle: c.cle, libelle: c.libelle, type: c.type, obligatoire: c.obligatoire, ordre, aide: c.aide, options: c.options,
      }));
    if (appels.length === 0) {
      return;
    }
    this.enCours.set(true);
    forkJoin(appels).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.enCours.set(false);
        this.charger();
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.erreur.set(lireErreur(err).message);
        this.charger();
      },
    });
  }

  private charger(): void {
    this.api.champs(this.serviceId()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (liste) => {
        this.champs.set([...liste].sort((a, b) => a.ordre - b.ordre));
        this.chargement.set(false);
      },
      error: (err: unknown) => {
        this.erreur.set(lireErreur(err).message);
        this.chargement.set(false);
      },
    });
  }
}
