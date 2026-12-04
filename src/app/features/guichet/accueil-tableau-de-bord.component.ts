import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { TableauBordAccueil } from '../../core/models/guichet.models';
import { AccueilService } from '../../core/services/accueil.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';

interface Indicateur { icone: string; valeur: string; libelle: string; teinte: string; }

/** Accueil du guichet : activité du jour et accès rapide à un citoyen ou à une demande. */
@Component({
  selector: 'app-accueil-tableau-de-bord',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="container page">
      <h1>Bonjour {{ auth.user()?.prenom }} ! 👋</h1>
      <p class="muted sous">Guichet : accueil des citoyens et encaissements en espèces</p>

      <div class="actions">
        <a class="btn btn-primary" routerLink="/accueil/citoyens"><mat-icon>person_search</mat-icon> Rechercher ou enregistrer un citoyen</a>
      </div>

      @if (erreur()) { <p class="alert alert-error">{{ erreur() }}</p> }

      <div class="stats">
        @for (i of indicateurs(); track i.libelle) {
          <div class="stat">
            <span [class]="'rond ' + i.teinte"><mat-icon>{{ i.icone }}</mat-icon></span>
            <div><strong>{{ i.valeur }}</strong><span>{{ i.libelle }}</span></div>
          </div>
        }
      </div>

      <section class="card ouvrir">
        <h2>Ouvrir une demande par son numéro</h2>
        <p class="muted">Le citoyen indique le numéro de sa demande (par exemple pour régler en espèces) : saisissez-le pour y accéder directement.</p>
        <form class="ligne" (submit)="ouvrir($event)" novalidate>
          <input class="input" inputmode="numeric" [formControl]="numero" placeholder="Numéro de la demande" aria-label="Numéro de la demande" />
          <button type="submit" class="btn btn-primary" [disabled]="numero.invalid">Ouvrir</button>
        </form>
      </section>
    </div>
  `,
  styles: [`
    .page { padding-block: 36px 8px; }
    .sous { margin-bottom: 22px; }
    .actions { margin-bottom: 26px; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 18px; margin-bottom: 28px; }
    .stat { display: flex; align-items: center; gap: 16px; padding: 18px 20px; border: 1px solid var(--c-line); border-radius: 16px; }
    .stat strong { display: block; font-size: 1.8rem; line-height: 1.1; }
    .stat span:not(.rond) { color: var(--c-muted); }
    .rond { display: grid; place-items: center; width: 60px; height: 60px; border-radius: 50%; flex-shrink: 0; }
    .rond mat-icon { width: 28px; height: 28px; font-size: 28px; }
    .rond.bleu { background: var(--c-blue-soft); color: var(--c-blue); }
    .rond.orange { background: var(--c-orange-soft); color: var(--c-orange); }
    .rond.vert { background: var(--c-mint); color: var(--c-green); }
    .rond.jaune { background: var(--c-yellow-soft); color: var(--c-yellow-ink); }
    .ouvrir { max-width: 640px; }
    .ouvrir h2 { font-size: 1.25rem; }
    .ligne { display: flex; gap: 10px; }
  `],
})
export class AccueilTableauDeBordComponent {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(AccueilService);
  private readonly router = inject(Router);

  protected readonly tableau = signal<TableauBordAccueil | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly numero = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^\d{1,12}$/)] });
  private readonly fcfa = new FcfaPipe();

  protected readonly indicateurs = computed<Indicateur[]>(() => {
    const t = this.tableau();
    if (!t) {
      return [];
    }
    return [
      { icone: 'note_add', valeur: String(t.demandesCreeesAujourdhui), libelle: 'Demandes créées aujourd’hui', teinte: 'bleu' },
      { icone: 'person_add', valeur: String(t.citoyensEnregistresAujourdhui), libelle: 'Citoyens enregistrés aujourd’hui', teinte: 'vert' },
      { icone: 'payments', valeur: String(t.encaissementsAujourdhui), libelle: 'Encaissements en espèces', teinte: 'jaune' },
      { icone: 'account_balance_wallet', valeur: this.fcfa.transform(t.montantEncaisseAujourdhui), libelle: 'Montant encaissé aujourd’hui', teinte: 'vert' },
      { icone: 'hourglass_top', valeur: String(t.enAttentePaiementAuGuichet), libelle: 'En attente de paiement au guichet', teinte: 'orange' },
    ];
  });

  constructor() {
    this.api.tableauDeBord().pipe(takeUntilDestroyed()).subscribe({
      next: (t) => this.tableau.set(t),
      error: (err: unknown) => this.erreur.set(lireErreur(err).message),
    });
  }

  protected ouvrir(event: Event): void {
    event.preventDefault();
    if (this.numero.valid) {
      void this.router.navigate(['/accueil/demandes', Number(this.numero.value)]);
    }
  }
}
