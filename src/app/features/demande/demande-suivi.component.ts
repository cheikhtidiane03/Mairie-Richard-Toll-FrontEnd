import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { StatutDemande } from '../../core/models/api.models';

/** Ce dont la frise a besoin : disponible aussi bien côté citoyen que côté personnel. */
export interface DonneesSuivi {
  statut: StatutDemande;
  montant: number;
  delaiLegal: number | null;
  dateSoumission: string | null;
  dateTraitement: string | null;
}

type Etat = 'fait' | 'courant' | 'attente' | 'echec';
interface EtapeSuivi { libelle: string; detail: string | null; etat: Etat; }

function jour(iso: string | null | undefined): string | null {
  return iso ? new Date(iso).toLocaleDateString('fr-FR') : null;
}

/** Frise des étapes d'une demande, calculée à partir de son statut et de ses dates. */
@Component({
  selector: 'app-demande-suivi',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <ol class="suivi">
      @for (e of etapes(); track e.libelle) {
        <li [class]="'etape ' + e.etat">
          <span class="point"><mat-icon>{{ icone(e.etat) }}</mat-icon></span>
          <div><strong>{{ e.libelle }}</strong>@if (e.detail) { <small>{{ e.detail }}</small> }</div>
        </li>
      }
    </ol>
  `,
  styles: [`
    .suivi { margin: 0; padding: 0; list-style: none; }
    .etape { position: relative; display: flex; gap: 12px; padding-bottom: 18px; }
    .etape:not(:last-child)::before { content: ''; position: absolute; left: 11px; top: 26px; bottom: 2px; width: 2px; background: var(--c-line); }
    .point mat-icon { width: 24px; height: 24px; font-size: 24px; }
    small { display: block; color: var(--c-muted); }
    .fait .point { color: var(--c-green); }
    .fait:not(:last-child)::before { background: var(--c-green); }
    .courant .point { color: var(--c-orange); }
    .courant strong { color: var(--c-ink); }
    .attente { color: var(--c-muted); }
    .attente .point { color: var(--c-muted); }
    .echec .point { color: var(--c-red); }
  `],
})
export class DemandeSuiviComponent {
  readonly demande = input.required<DonneesSuivi>();
  readonly paiement = input<{ datePaiement: string | null } | null>(null);

  protected readonly etapes = computed<EtapeSuivi[]>(() => {
    const d = this.demande();
    const s = d.statut;
    const etapes: EtapeSuivi[] = [];

    const envoyee = s !== 'BROUILLON';
    etapes.push({
      libelle: 'Demande envoyée',
      detail: envoyee ? jour(d.dateSoumission) : 'Brouillon : à compléter puis envoyer',
      etat: envoyee ? 'fait' : 'courant',
    });

    if (d.montant > 0) {
      const paye = s !== 'BROUILLON' && s !== 'PAIEMENT_ATTENTE';
      const enAttente = s === 'PAIEMENT_ATTENTE';
      etapes.push({
        libelle: 'Paiement des frais',
        detail: paye ? (jour(this.paiement()?.datePaiement) ?? 'Frais réglés') : enAttente ? 'En attente de votre paiement' : null,
        etat: paye ? 'fait' : enAttente ? 'courant' : 'attente',
      });
    }

    const enTraitement = s === 'EN_TRAITEMENT' || s === 'COMPLEMENT_REQUIS';
    const terminee = s === 'VALIDEE' || s === 'REJETEE';
    etapes.push({
      libelle: 'Traitement par la mairie',
      detail: s === 'COMPLEMENT_REQUIS' ? 'Des éléments vous sont demandés'
        : enTraitement ? (d.delaiLegal ? `Délai légal : ${d.delaiLegal} jour(s)` : 'En cours') : null,
      etat: terminee ? 'fait' : enTraitement ? 'courant' : 'attente',
    });

    etapes.push({
      libelle: s === 'REJETEE' ? 'Demande rejetée' : s === 'VALIDEE' ? 'Demande validée' : 'Décision',
      detail: terminee ? jour(d.dateTraitement) : null,
      etat: s === 'VALIDEE' ? 'fait' : s === 'REJETEE' ? 'echec' : 'attente',
    });
    return etapes;
  });

  protected icone(etat: Etat): string {
    switch (etat) {
      case 'fait': return 'check_circle';
      case 'courant': return 'radio_button_checked';
      case 'echec': return 'cancel';
      default: return 'radio_button_unchecked';
    }
  }
}
