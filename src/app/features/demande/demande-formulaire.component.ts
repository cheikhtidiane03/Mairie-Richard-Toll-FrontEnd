import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Observable, of, switchMap, tap } from 'rxjs';
import { ChampDemande, DemandeDetail } from '../../core/models/demande.models';
import { DemandeService, EspaceDemande } from '../../core/services/demande.service';
import { lireErreur } from '../../core/util/api-error';
import { formaterTaille, validerFichier } from '../../core/util/fichiers';
import { FcfaPipe } from '../../shared/fcfa.pipe';

type Etape = 'infos' | 'pieces' | 'recap';

/**
 * Saisie d'une demande. Mode « brouillon » : assistant en étapes (informations, pièces, récapitulatif) puis envoi.
 * Mode « complément » : seuls les éléments demandés par la mairie sont modifiables, puis on renvoie la demande.
 * Les pièces sont envoyées dès qu'elles sont choisies ; les réponses sont enregistrées à chaque étape.
 */
@Component({
  selector: 'app-demande-formulaire',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule, FcfaPipe],
  template: `
    @if (mode() === 'brouillon') {
      <ol class="barre-etapes" aria-label="Étapes de la demande">
        @for (e of etapes(); track e; let i = $index) {
          <li [class.actif]="i === indexEtape()" [class.fait]="i < indexEtape()">
            <span class="pastille">{{ i + 1 }}</span><span class="nom">{{ libellesEtapes[e] }}</span>
          </li>
        }
      </ol>
    }

    @if (erreurs().length > 0) {
      <div class="alert alert-error" role="alert"><ul>@for (m of erreurs(); track m) { <li>{{ m }}</li> }</ul></div>
    }

    @if (afficher('infos')) {
      <section>
        @if (mode() === 'complement') { <h4>Informations à corriger ou compléter</h4> }
        @for (c of champsInfos(); track c.cle) {
          <div class="field">
            <label [for]="'champ-' + c.cle">{{ c.libelle }} @if (c.obligatoire) { <span class="req">*</span> }</label>
            @switch (c.type) {
              @case ('TEXTE_LONG') {
                <textarea class="input" rows="4" [id]="'champ-' + c.cle" [formControl]="controle(c.cle)" [class.invalide]="invalide(c)"></textarea>
              }
              @case ('LISTE') {
                <select class="input" [id]="'champ-' + c.cle" [formControl]="controle(c.cle)" [class.invalide]="invalide(c)">
                  <option value="">Choisir…</option>
                  @for (o of c.options; track o) { <option [value]="o">{{ o }}</option> }
                </select>
              }
              @case ('DATE') {
                <input class="input" type="date" [id]="'champ-' + c.cle" [formControl]="controle(c.cle)" [class.invalide]="invalide(c)" />
              }
              @case ('NOMBRE') {
                <input class="input" type="text" inputmode="decimal" [id]="'champ-' + c.cle" [formControl]="controle(c.cle)" [class.invalide]="invalide(c)" />
              }
              @default {
                <input class="input" type="text" [id]="'champ-' + c.cle" [formControl]="controle(c.cle)" [class.invalide]="invalide(c)" />
              }
            }
            @if (c.aide) { <p class="aide">{{ c.aide }}</p> }
          </div>
        }
      </section>
    }

    @if (afficher('pieces')) {
      <section>
        @if (mode() === 'complement') { <h4>Pièces à fournir</h4> } @else { <p class="muted">Formats acceptés : PDF, JPEG, PNG. 5 Mo maximum par fichier.</p> }
        @for (c of champsPieces(); track c.cle) {
          <div class="piece">
            <div class="piece-tete">
              <strong>{{ c.libelle }}</strong>@if (c.obligatoire) { <span class="req"> *</span> }
              @if (mode() === 'complement') {
                <span class="badge" [class]="c.complementFourni ? 'badge-vert' : 'badge-orange'">{{ c.complementFourni ? 'Fournie' : 'À fournir' }}</span>
              }
            </div>
            @if (c.aide) { <p class="aide">{{ c.aide }}</p> }
            @if (c.piece; as p) {
              <div class="fichier-ok">
                <mat-icon>description</mat-icon>
                <span>{{ p.nomOriginal }} <small>({{ taille(p.tailleOctets) }})</small></span>
                <button type="button" class="lien" (click)="telecharger(c)">Télécharger</button>
                <button type="button" class="lien danger" (click)="retirer(c)" [disabled]="televersement() === c.cle">Retirer</button>
              </div>
            }
            <input #f type="file" class="sr-only" [id]="'fichier-' + c.cle"
                   accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" (change)="choisirFichier(c, f)" />
            <label class="btn btn-outline btn-sm" [for]="'fichier-' + c.cle">{{ c.piece ? 'Remplacer le fichier' : 'Choisir un fichier' }}</label>
            @if (televersement() === c.cle) { <span class="muted"> Envoi en cours…</span> }
            @if (erreurFichier(c.cle); as e) { <p class="field-error">{{ e }}</p> }
          </div>
        }
      </section>
    }

    @if (afficher('recap')) {
      <section>
        <h4>Vérifiez votre demande avant de l'envoyer</h4>
        <dl class="recap">
          @for (c of demande().champs; track c.cle) {
            <div class="ligne">
              <dt>{{ c.libelle }}</dt>
              <dd>
                @if (c.type === 'FICHIER') { {{ c.piece ? c.piece.nomOriginal : 'Non fournie' }} }
                @else { {{ c.valeur || 'Non renseigné' }} }
              </dd>
            </div>
          }
        </dl>
        <p class="cout">Frais : <strong>{{ demande().montant | fcfa }}</strong>@if (demande().delaiLegal) { · Délai légal : {{ demande().delaiLegal }} jour(s) }</p>
        @if (demande().montant > 0) { <p class="muted">Vous pourrez régler les frais juste après l'envoi.</p> }
        <label class="certif">
          <input type="checkbox" [checked]="certifie()" (change)="certifie.set(!certifie())" />
          {{ espace() === 'accueil' ? 'Le citoyen certifie l’exactitude des informations fournies.' : 'Je certifie l’exactitude des informations fournies.' }}
        </label>
      </section>
    }

    <div class="actions">
      @if (mode() === 'brouillon') {
        @if (indexEtape() > 0) { <button type="button" class="btn btn-outline" (click)="precedent()" [disabled]="enCours()">Précédent</button> }
        <button type="button" class="btn btn-outline" (click)="enregistrerBrouillon()" [disabled]="enCours()">Enregistrer</button>
        @if (etapeCourante() !== 'recap') {
          <button type="button" class="btn btn-primary" (click)="suivant()" [disabled]="enCours()">Suivant</button>
        } @else {
          <button type="button" class="btn btn-primary" (click)="envoyer()" [disabled]="enCours() || !certifie()">Envoyer ma demande</button>
        }
      } @else {
        <button type="button" class="btn btn-primary" (click)="renvoyer()" [disabled]="enCours()">Renvoyer ma demande</button>
      }
    </div>
  `,
  styles: [`
    .barre-etapes { display: flex; gap: 8px; margin: 0 0 22px; padding: 0; list-style: none; }
    .barre-etapes li { display: flex; align-items: center; gap: 8px; flex: 1; padding: 8px 12px; border-radius: 999px; background: var(--c-surface); color: var(--c-muted); font-weight: 500; }
    .barre-etapes li.actif { background: var(--c-green); color: #fff; }
    .barre-etapes li.fait { background: var(--c-mint); color: var(--c-accent-ink); }
    .pastille { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: #fff; color: #121212; font-size: .85rem; font-weight: 700; }
    @media (max-width: 560px) { .nom { display: none; } .barre-etapes li { justify-content: center; } }
    h4 { margin: 4px 0 14px; font-size: 1.1rem; }
    .aide { margin: 6px 0 0; color: var(--c-muted); font-size: .88rem; }
    .piece { margin-bottom: 14px; padding: 14px 16px; border: 1px solid var(--c-line); border-radius: 14px; }
    .piece-tete { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 6px; }
    .fichier-ok { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin: 8px 0; padding: 8px 12px; border-radius: 10px; background: var(--c-mint); }
    .fichier-ok mat-icon { color: var(--c-green); }
    .lien { padding: 0; border: 0; background: none; color: var(--c-accent-text); font: inherit; font-weight: 500; text-decoration: underline; cursor: pointer; }
    .lien.danger { color: var(--c-red); }
    .recap { margin: 0 0 14px; }
    .recap .ligne { display: grid; grid-template-columns: 200px 1fr; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--c-line); }
    .recap dt { color: var(--c-muted); }
    .recap dd { margin: 0; word-break: break-word; }
    @media (max-width: 560px) { .recap .ligne { grid-template-columns: 1fr; gap: 2px; } }
    .cout { margin: 14px 0 6px; }
    .certif { display: flex; align-items: flex-start; gap: 10px; margin: 14px 0; cursor: pointer; }
    .certif input { width: 20px; height: 20px; margin-top: 2px; accent-color: var(--c-green); }
    .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: 22px; }
  `],
})
export class DemandeFormulaireComponent {
  readonly demande = input.required<DemandeDetail>();
  readonly mode = input.required<'brouillon' | 'complement'>();
  /** Citoyen lui-même, ou agent d'accueil qui saisit à sa place : les routes de l'API diffèrent. */
  readonly espace = input<EspaceDemande>('citoyen');
  /** Émis chaque fois que le serveur renvoie la demande à jour (enregistrement, pièce ajoutée ou retirée). */
  readonly demandeChange = output<DemandeDetail>();
  /** Émis après l'envoi (brouillon) ou le renvoi (complément). */
  readonly terminee = output<DemandeDetail>();

  private readonly api = inject(DemandeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = new FormGroup<Record<string, FormControl<string>>>({});
  protected readonly indexEtape = signal(0);
  protected readonly enCours = signal(false);
  protected readonly televersement = signal<string | null>(null);
  protected readonly erreursFichier = signal<Record<string, string>>({});
  protected readonly erreurs = signal<string[]>([]);
  protected readonly certifie = signal(false);

  protected readonly libellesEtapes: Record<Etape, string> = { infos: 'Informations', pieces: 'Pièces jointes', recap: 'Récapitulatif' };
  protected readonly taille = formaterTaille;

  private readonly editables = computed(() =>
    this.demande().champs.filter((c) => this.mode() === 'brouillon' || c.complementDemande));
  protected readonly champsInfos = computed(() => this.editables().filter((c) => c.type !== 'FICHIER'));
  protected readonly champsPieces = computed(() => this.editables().filter((c) => c.type === 'FICHIER'));
  protected readonly etapes = computed<Etape[]>(() => {
    const etapes: Etape[] = [];
    if (this.champsInfos().length > 0) { etapes.push('infos'); }
    if (this.champsPieces().length > 0) { etapes.push('pieces'); }
    etapes.push('recap');
    return etapes;
  });
  protected readonly etapeCourante = computed<Etape>(() => this.etapes()[Math.min(this.indexEtape(), this.etapes().length - 1)]);

  constructor() {
    // Crée les champs de saisie ; ne touche pas à ce que l'utilisateur est en train de modifier
    effect(() => {
      const d = this.demande();
      untracked(() => this.synchroniser(d));
    });
  }

  protected afficher(etape: Etape): boolean {
    return this.mode() === 'brouillon' ? this.etapeCourante() === etape : etape !== 'recap';
  }

  protected controle(cle: string): FormControl<string> {
    const existant = this.form.controls[cle];
    if (existant) {
      return existant;
    }
    const nouveau = new FormControl('', { nonNullable: true });
    this.form.addControl(cle, nouveau);
    return nouveau;
  }

  protected invalide(c: ChampDemande): boolean {
    const ctrl = this.controle(c.cle);
    return c.obligatoire && ctrl.touched && ctrl.value.trim() === '';
  }

  protected erreurFichier(cle: string): string | null {
    return this.erreursFichier()[cle] ?? null;
  }

  // ---------------------------------------------------------------- navigation entre les étapes

  protected precedent(): void {
    this.erreurs.set([]);
    this.indexEtape.update((i) => Math.max(0, i - 1));
  }

  protected suivant(): void {
    this.erreurs.set([]);
    const etape = this.etapeCourante();
    if (etape === 'infos') {
      const manquants = this.champsInfos().filter((c) => c.obligatoire && this.controle(c.cle).value.trim() === '');
      if (manquants.length > 0) {
        this.champsInfos().forEach((c) => this.controle(c.cle).markAsTouched());
        this.erreurs.set(manquants.map((c) => `« ${c.libelle} » est obligatoire.`));
        return;
      }
      this.executer(this.sauvegarder(), () => this.avancer());
    } else if (etape === 'pieces') {
      const manquantes = this.champsPieces().filter((c) => c.obligatoire && !c.renseigne);
      if (manquantes.length > 0) {
        this.erreurs.set(manquantes.map((c) => `La pièce « ${c.libelle} » est obligatoire.`));
        return;
      }
      this.avancer();
    }
  }

  protected enregistrerBrouillon(): void {
    this.executer(this.sauvegarder(), () => this.erreurs.set([]));
  }

  protected envoyer(): void {
    const id = this.demande().id;
    this.executer(this.sauvegarder().pipe(switchMap(() => this.api.soumettre(id, this.espace()))), (d) => {
      this.demandeChange.emit(d);
      this.terminee.emit(d);
    });
  }

  protected renvoyer(): void {
    const infosVides = this.champsInfos().filter((c) => this.controle(c.cle).value.trim() === '');
    const piecesManquantes = this.champsPieces().filter((c) => !c.complementFourni);
    if (infosVides.length > 0 || piecesManquantes.length > 0) {
      this.champsInfos().forEach((c) => this.controle(c.cle).markAsTouched());
      this.erreurs.set([
        ...infosVides.map((c) => `Renseignez « ${c.libelle} ».`),
        ...piecesManquantes.map((c) => `Fournissez la pièce « ${c.libelle} ».`),
      ]);
      return;
    }
    const id = this.demande().id;
    this.executer(this.sauvegarder().pipe(switchMap(() => this.api.renvoyer(id, this.espace()))), (d) => {
      this.demandeChange.emit(d);
      this.terminee.emit(d);
    });
  }

  // ---------------------------------------------------------------- pièces

  protected choisirFichier(c: ChampDemande, entree: HTMLInputElement): void {
    const fichier = entree.files?.item(0) ?? null;
    entree.value = ''; // permet de rechoisir le même fichier
    if (!fichier) {
      return;
    }
    const probleme = validerFichier(fichier);
    if (probleme) {
      this.definirErreurFichier(c.cle, probleme);
      return;
    }
    this.definirErreurFichier(c.cle, null);
    this.televersement.set(c.cle);
    this.api.televerser(this.demande().id, c.cle, fichier, this.espace()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => {
        this.televersement.set(null);
        this.demandeChange.emit(d);
      },
      error: (err: unknown) => {
        this.televersement.set(null);
        this.definirErreurFichier(c.cle, lireErreur(err).message);
      },
    });
  }

  protected retirer(c: ChampDemande): void {
    this.televersement.set(c.cle);
    this.api.supprimerPiece(this.demande().id, c.cle, this.espace()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => {
        this.televersement.set(null);
        this.demandeChange.emit(d);
      },
      error: (err: unknown) => {
        this.televersement.set(null);
        this.definirErreurFichier(c.cle, lireErreur(err).message);
      },
    });
  }

  protected telecharger(c: ChampDemande): void {
    this.api.telechargerPiece(this.demande().id, c.cle, c.piece?.nomOriginal ?? 'piece', this.espace());
  }

  // ---------------------------------------------------------------- interne

  private synchroniser(d: DemandeDetail): void {
    for (const c of d.champs) {
      if (c.type === 'FICHIER') {
        continue;
      }
      const ctrl = this.form.controls[c.cle];
      if (!ctrl) {
        this.form.addControl(c.cle, new FormControl(c.valeur ?? '', { nonNullable: true }));
      } else if (ctrl.pristine) {
        ctrl.setValue(c.valeur ?? '', { emitEvent: false });
      }
    }
  }

  /** Enregistre les réponses des champs modifiables (rien à envoyer s'il n'y en a pas). */
  private sauvegarder(): Observable<DemandeDetail> {
    if (this.champsInfos().length === 0) {
      return of(this.demande());
    }
    const reponses: Record<string, string> = {};
    for (const c of this.champsInfos()) {
      reponses[c.cle] = this.controle(c.cle).value.trim();
    }
    return this.api.enregistrerReponses(this.demande().id, reponses, this.espace()).pipe(
      tap((d) => {
        this.demandeChange.emit(d);
        this.form.markAsPristine();
        Object.values(this.form.controls).forEach((ctrl) => ctrl.markAsPristine());
      }),
    );
  }

  private avancer(): void {
    this.indexEtape.update((i) => Math.min(i + 1, this.etapes().length - 1));
  }

  private definirErreurFichier(cle: string, message: string | null): void {
    this.erreursFichier.update((m) => {
      const copie = { ...m };
      if (message) {
        copie[cle] = message;
      } else {
        delete copie[cle];
      }
      return copie;
    });
  }

  private executer<T>(source: Observable<T>, succes: (valeur: T) => void): void {
    this.enCours.set(true);
    this.erreurs.set([]);
    source.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (valeur) => {
        this.enCours.set(false);
        succes(valeur);
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        const e = lireErreur(err);
        this.erreurs.set([e.message, ...e.details]);
      },
    });
  }
}
