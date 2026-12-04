import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { StatistiquesAdmin } from '../../core/models/admin.models';
import { AdminService } from '../../core/services/admin.service';
import { lireErreur } from '../../core/util/api-error';
import { GraphiqueComponent } from '../../shared/graphique.component';
import { CleCouleur, SerieGraphique, jourCourt } from '../../shared/graphique-util';
import { COULEURS_GRAPHIQUE, LIBELLES_STATUT, LISTE_STATUTS } from '../../shared/statut-demande';

const LIBELLES_CANAL: Record<string, string> = { EN_LIGNE: 'En ligne', GUICHET: 'Au guichet' };
const LIBELLES_MOYEN: Record<string, string> = { WAVE: 'Wave', ORANGE_MONEY: 'Orange Money', ESPECES: 'Espèces' };
const COULEURS_MOYEN: Record<string, CleCouleur> = { WAVE: 'bleu', ORANGE_MONEY: 'orange', ESPECES: 'accent' };
const LIBELLES_ROLE: Record<string, string> = {
  CITOYEN: 'Citoyens', AGENT: 'Agents', CHEF_SERVICE: 'Chefs de service', AGENT_ACCUEIL: "Agents d'accueil", ADMINISTRATEUR: 'Administrateurs',
};

interface Indicateur { icone: string; valeur: string; libelle: string; teinte: string; }
interface Donnees { libelles: string[]; series: SerieGraphique[]; }

/** Vue d'ensemble : volume, délais, revenus et répartition des demandes sur une période. */
@Component({
  selector: 'app-statistiques-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, GraphiqueComponent],
  template: `
    <div class="container page">
      <div class="barre">
        <h1>Statistiques</h1>
        <label class="periode">Période
          <select class="input" #p (change)="changer(+p.value)" aria-label="Période">
            @for (j of periodes; track j) { <option [value]="j" [selected]="j === jours()">{{ j }} derniers jours</option> }
          </select>
        </label>
      </div>

      @if (erreur()) { <p class="alert alert-error">{{ erreur() }}</p> }

      @if (stats(); as s) {
        <div class="stats">
          @for (i of indicateurs(); track i.libelle) {
            <div class="stat">
              <span [class]="'rond ' + i.teinte"><mat-icon>{{ i.icone }}</mat-icon></span>
              <div><strong>{{ i.valeur }}</strong><span>{{ i.libelle }}</span></div>
            </div>
          }
        </div>

        <div class="grille">
          <section class="card large">
            <h2>Demandes soumises par jour</h2>
            <app-graphique type="ligne" titre="Demandes soumises par jour" [libelles]="parJour().libelles" [series]="parJour().series" [hauteur]="270" />
          </section>

          <section class="card">
            <h2>Demandes par statut</h2>
            @if (parStatut().libelles.length === 0) { <p class="muted">Aucune demande sur la période.</p> } @else {
              <app-graphique type="anneau" titre="Demandes par statut" [libelles]="parStatut().libelles" [series]="parStatut().series" [hauteur]="270" />
            }
          </section>

          <section class="card">
            <h2>Canal de dépôt</h2>
            @if (parCanal().libelles.length === 0) { <p class="muted">Aucune demande sur la période.</p> } @else {
              <app-graphique type="anneau" titre="Demandes par canal de dépôt" [libelles]="parCanal().libelles" [series]="parCanal().series" [hauteur]="270" />
            }
          </section>

          <section class="card">
            <h2>Par catégorie</h2>
            @if (parCategorie().libelles.length === 0) { <p class="muted">Aucune donnée sur la période.</p> } @else {
              <app-graphique type="barres-horizontales" titre="Demandes par catégorie" [libelles]="parCategorie().libelles" [series]="parCategorie().series" [hauteur]="hauteurBarres(parCategorie().libelles.length)" />
            }
          </section>

          <section class="card">
            <h2>Services les plus demandés</h2>
            @if (parService().libelles.length === 0) { <p class="muted">Aucune donnée sur la période.</p> } @else {
              <app-graphique type="barres-horizontales" titre="Services les plus demandés" [libelles]="parService().libelles" [series]="parService().series" [hauteur]="hauteurBarres(parService().libelles.length)" />
            }
          </section>

          <section class="card">
            <h2>Revenus par moyen de paiement</h2>
            @if (s.revenusParMoyen.length === 0) { <p class="muted">Aucun paiement sur la période.</p> } @else {
              <app-graphique type="barres" titre="Revenus par moyen de paiement" unite="FCFA" [libelles]="revenus().libelles" [series]="revenus().series" [hauteur]="220" />
              <table class="tableau">
                <thead><tr><th>Moyen</th><th class="num">Paiements</th><th class="num">Montant</th></tr></thead>
                <tbody>@for (r of s.revenusParMoyen; track r.moyen) {
                  <tr><td>{{ moyen(r.moyen) }}</td><td class="num">{{ r.nombre }}</td><td class="num">{{ montant(r.montant) }}</td></tr>
                }</tbody>
              </table>
            }
          </section>

          <section class="card">
            <h2>Caisse en espèces par agent</h2>
            @if (s.especesParAgent.length === 0) { <p class="muted">Aucun encaissement en espèces sur la période.</p> } @else {
              <table class="tableau">
                <thead><tr><th>Agent</th><th class="num">Encaissements</th><th class="num">Montant</th></tr></thead>
                <tbody>@for (c of s.especesParAgent; track c.agent) {
                  <tr><td>{{ c.agent }}</td><td class="num">{{ c.nombre }}</td><td class="num">{{ montant(c.montant) }}</td></tr>
                }</tbody>
              </table>
            }
          </section>

          <section class="card">
            <h2>Comptes par rôle</h2>
            <app-graphique type="barres-horizontales" titre="Comptes par rôle" [libelles]="parRole().libelles" [series]="parRole().series" [hauteur]="hauteurBarres(parRole().libelles.length)" />
          </section>
        </div>
      }
    </div>
  `,
  styles: [`
    .page { padding-block: 28px 8px; }
    .barre { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 20px; }
    .barre h1 { margin: 0; font-size: 1.9rem; }
    .periode { display: flex; flex-direction: column; gap: 4px; color: var(--c-muted); font-size: .9rem; }
    .periode select { min-height: 44px; padding-block: 8px; width: auto; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .stat { display: flex; align-items: center; gap: 14px; padding: 16px 18px; border: 1px solid var(--c-line); border-radius: 16px; background: var(--c-card); }
    .stat strong { display: block; font-size: 1.6rem; line-height: 1.1; }
    .stat span:not(.rond) { color: var(--c-muted); }
    .rond { display: grid; place-items: center; width: 54px; height: 54px; border-radius: 50%; flex-shrink: 0; }
    .rond mat-icon { width: 26px; height: 26px; font-size: 26px; }
    .rond.bleu { background: var(--c-blue-soft); color: var(--c-blue); }
    .rond.orange { background: var(--c-orange-soft); color: var(--c-orange); }
    .rond.rouge { background: var(--c-red-soft); color: var(--c-red); }
    .rond.vert { background: var(--c-mint); color: var(--c-green); }
    .grille { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr)); gap: 20px; }
    .large { grid-column: 1 / -1; }
    .card { min-width: 0; }
    h2 { margin-bottom: 14px; font-size: 1.15rem; }
    .tableau { width: 100%; margin-top: 14px; border-collapse: collapse; }
    .tableau th, .tableau td { padding: 8px 6px; border-top: 1px solid var(--c-line); text-align: left; }
    .tableau th { color: var(--c-muted); font-weight: 500; border-top: 0; }
    .num { text-align: right !important; white-space: nowrap; }
  `],
})
export class StatistiquesAdminComponent {
  private readonly api = inject(AdminService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly periodes = [7, 30, 90, 365];
  protected readonly jours = signal(30);
  protected readonly stats = signal<StatistiquesAdmin | null>(null);
  protected readonly erreur = signal<string | null>(null);

  protected readonly indicateurs = computed<Indicateur[]>(() => {
    const s = this.stats();
    if (!s) {
      return [];
    }
    const dec = (v: number | null, suf: string) => (v === null ? 'n/d' : v.toFixed(1).replace('.', ',') + suf);
    return [
      { icone: 'description', valeur: String(s.demandesSoumises), libelle: 'Demandes soumises', teinte: 'bleu' },
      { icone: 'alarm', valeur: String(s.enRetard), libelle: 'En retard (délai légal dépassé)', teinte: 'rouge' },
      { icone: 'schedule', valeur: dec(s.delaiMoyenJours, ' j'), libelle: 'Délai moyen de traitement', teinte: 'bleu' },
      { icone: 'percent', valeur: dec(s.tauxRejetPourcent, ' %'), libelle: 'Taux de rejet', teinte: 'orange' },
      { icone: 'payments', valeur: this.montant(s.revenusTotal), libelle: 'Revenus collectés', teinte: 'vert' },
    ];
  });

  protected readonly parJour = computed<Donnees>(() => {
    const pts = this.stats()?.soumissionsParJour ?? [];
    return { libelles: pts.map((p) => jourCourt(p.jour)), series: [{ nom: 'Demandes soumises', valeurs: pts.map((p) => p.nombre) }] };
  });
  protected readonly parStatut = computed<Donnees>(() => {
    const s = this.stats();
    const presents = s ? LISTE_STATUTS.filter((st) => (s.demandesParStatut[st] ?? 0) > 0) : [];
    return {
      libelles: presents.map((st) => LIBELLES_STATUT[st]),
      series: [{ nom: 'Demandes', valeurs: presents.map((st) => s?.demandesParStatut[st] ?? 0), couleurs: presents.map((st) => COULEURS_GRAPHIQUE[st]) }],
    };
  });
  protected readonly parCanal = computed<Donnees>(() => this.depuisRecord(this.stats()?.demandesParCanal, LIBELLES_CANAL, 'Demandes', ['accent', 'bleu']));
  protected readonly parRole = computed<Donnees>(() => this.depuisRecord(this.stats()?.comptesParRole, LIBELLES_ROLE, 'Comptes'));
  protected readonly parCategorie = computed<Donnees>(() => this.depuisLignes(this.stats()?.demandesParCategorie ?? [], 10));
  protected readonly parService = computed<Donnees>(() => this.depuisLignes(this.stats()?.demandesParService ?? [], 8));
  protected readonly revenus = computed<Donnees>(() => {
    const lignes = this.stats()?.revenusParMoyen ?? [];
    return {
      libelles: lignes.map((r) => this.moyen(r.moyen)),
      series: [{ nom: 'Montant', valeurs: lignes.map((r) => r.montant), couleurs: lignes.map((r) => COULEURS_MOYEN[r.moyen] ?? 'gris') }],
    };
  });

  constructor() {
    this.charger();
  }

  protected changer(jours: number): void {
    this.jours.set(jours);
    this.charger();
  }

  protected montant(n: number): string {
    return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n) + ' FCFA';
  }

  protected moyen(cle: string): string {
    return LIBELLES_MOYEN[cle] ?? cle;
  }

  /** Une barre horizontale occupe environ 38 px. */
  protected hauteurBarres(nombre: number): number {
    return Math.max(150, 38 * nombre + 40);
  }

  private depuisRecord(valeurs: Record<string, number> | undefined, libelles: Record<string, string>, nom: string, couleurs?: CleCouleur[]): Donnees {
    const entrees = Object.entries(valeurs ?? {});
    return { libelles: entrees.map(([cle]) => libelles[cle] ?? cle), series: [{ nom, valeurs: entrees.map(([, v]) => v), couleurs }] };
  }

  private depuisLignes(lignes: { libelle: string; nombre: number }[], max: number): Donnees {
    const triees = [...lignes].sort((a, b) => b.nombre - a.nombre).slice(0, max);
    return { libelles: triees.map((l) => l.libelle), series: [{ nom: 'Demandes', valeurs: triees.map((l) => l.nombre) }] };
  }

  private charger(): void {
    this.erreur.set(null);
    this.api.statistiques(this.jours()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (s) => this.stats.set(s),
      error: (err: unknown) => this.erreur.set(lireErreur(err).message),
    });
  }
}
