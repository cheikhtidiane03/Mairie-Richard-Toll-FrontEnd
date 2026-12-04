import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { TableauBordChef } from '../../core/models/personnel.models';
import { PersonnelService } from '../../core/services/personnel.service';
import { lireErreur } from '../../core/util/api-error';
import { GraphiqueComponent } from '../../shared/graphique.component';

interface Indicateur { icone: string; valeur: string; libelle: string; teinte: string; lien: string | null; params: Record<string, string | undefined>; }

/** Pilotage du service : indicateurs sur une période et charge de travail de chaque agent. */
@Component({
  selector: 'app-chef-tableau-de-bord',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, GraphiqueComponent],
  template: `
    <div class="container page">
      <h1>Bonjour {{ auth.user()?.prenom }} ! 👋</h1>
      <p class="muted sous">Pilotage de votre service</p>
      <div class="actions">
        <a class="btn btn-primary" routerLink="/agent/demandes"><mat-icon>inbox</mat-icon> Demandes du service</a>
        <a class="btn btn-outline" routerLink="/agent/demandes" [queryParams]="{ affectation: 'NON_AFFECTEES' }"><mat-icon>assignment_ind</mat-icon> À affecter</a>
        <a class="btn btn-outline" routerLink="/agent/demandes" [queryParams]="{ affectation: 'MOI' }"><mat-icon>person</mat-icon> Mes demandes</a>
        <a class="btn btn-outline" routerLink="/agent/reclamations"><mat-icon>report</mat-icon> Réclamations</a>
        <label class="periode">Période
          <select class="input" #p (change)="changerPeriode(+p.value)" aria-label="Période">
            @for (j of periodes; track j) { <option [value]="j" [selected]="j === jours()">{{ j }} derniers jours</option> }
          </select>
        </label>
      </div>

      @if (erreur()) { <p class="alert alert-error">{{ erreur() }}</p> }

      <div class="stats">
        @for (i of indicateurs(); track i.libelle) {
          @if (i.lien; as lien) {
            <a class="stat lien" [routerLink]="lien" [queryParams]="i.params">
              <span [class]="'rond ' + i.teinte"><mat-icon>{{ i.icone }}</mat-icon></span>
              <div><strong>{{ i.valeur }}</strong><span>{{ i.libelle }}</span></div>
            </a>
          } @else {
            <div class="stat">
              <span [class]="'rond ' + i.teinte"><mat-icon>{{ i.icone }}</mat-icon></span>
              <div><strong>{{ i.valeur }}</strong><span>{{ i.libelle }}</span></div>
            </div>
          }
        }
      </div>

      @if (tableau(); as t) {
        <div class="graphes">
          <section class="card">
            <h2>Répartition sur la période</h2>
            <app-graphique type="anneau" titre="Répartition des demandes du service sur la période" [libelles]="repartition().libelles" [series]="repartition().series" [hauteur]="260" />
          </section>
          @if (t.chargeParAgent.length > 0) {
            <section class="card">
              <h2>Demandes en cours par agent</h2>
              <app-graphique type="barres-horizontales" titre="Demandes en cours par agent" [libelles]="chargeLibelles()" [series]="chargeSeries()" [hauteur]="hauteurCharge()" />
            </section>
          }
        </div>
      }

      <section class="card">
        <h2>Charge de travail par agent</h2>
        <p class="muted">Demandes en cours de traitement ou en attente du citoyen. Pour affecter une demande, ouvrez-la depuis la liste « À affecter ».</p>
        @if (tableau(); as t) {
          @for (a of t.chargeParAgent; track a.id) {
            <div class="agent">
              <span class="nom">{{ a.prenom }} {{ a.nom }}<small class="muted">{{ a.email }}</small></span>
              <span class="barre" aria-hidden="true"><span class="rempli" [style.width.%]="largeur(a.demandesEnCours)"></span></span>
              <strong class="nombre">{{ a.demandesEnCours }}</strong>
            </div>
          } @empty {
            <p class="vide">Aucun agent n'est rattaché à votre périmètre.</p>
          }
        }
      </section>
    </div>
  `,
  styles: [`
    .page { padding-block: 36px 8px; }
    .sous { margin-bottom: 22px; }
    .actions { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; margin-bottom: 26px; }
    .periode { display: flex; flex-direction: column; gap: 4px; margin-left: auto; color: var(--c-muted); font-size: .9rem; }
    .periode select { min-height: 44px; padding-block: 8px; width: auto; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 18px; margin-bottom: 28px; }
    .stat { display: flex; align-items: center; gap: 16px; padding: 18px 20px; border: 1px solid var(--c-line); border-radius: 16px; color: var(--c-ink); text-decoration: none; }
    a.stat:hover { border-color: var(--c-green); box-shadow: 0 6px 18px color-mix(in srgb, var(--c-green) 14%, transparent); }
    .stat strong { display: block; font-size: 2rem; line-height: 1; }
    .stat span:not(.rond) { color: var(--c-muted); }
    .rond { display: grid; place-items: center; width: 60px; height: 60px; border-radius: 50%; flex-shrink: 0; }
    .rond mat-icon { width: 28px; height: 28px; font-size: 28px; }
    .rond.bleu { background: var(--c-blue-soft); color: var(--c-blue); }
    .rond.orange { background: var(--c-orange-soft); color: var(--c-orange); }
    .rond.rouge { background: var(--c-red-soft); color: var(--c-red); }
    .rond.vert { background: var(--c-mint); color: var(--c-green); }
    .rond.jaune { background: var(--c-yellow-soft); color: var(--c-yellow-ink); }
    .graphes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 360px), 1fr)); gap: 20px; margin-bottom: 28px; }
    .card h2 { font-size: 1.25rem; }
    .agent { display: grid; grid-template-columns: minmax(160px, 1.2fr) 2fr 40px; align-items: center; gap: 16px; padding: 10px 0; border-top: 1px solid var(--c-line); }
    .nom small { display: block; }
    .barre { height: 12px; border-radius: 999px; background: var(--c-surface); overflow: hidden; }
    .rempli { display: block; height: 100%; border-radius: 999px; background: var(--c-green); }
    .nombre { text-align: right; }
    @media (max-width: 640px) { .agent { grid-template-columns: 1fr 40px; } .barre { display: none; } .periode { margin-left: 0; } }
  `],
})
export class ChefTableauDeBordComponent {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(PersonnelService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly periodes = [7, 30, 90];
  protected readonly jours = signal(30);
  protected readonly tableau = signal<TableauBordChef | null>(null);
  protected readonly repartition = computed(() => {
    const t = this.tableau();
    return {
      libelles: ['Non affectées', 'En traitement', 'Compléments demandés', 'Validées', 'Rejetées'],
      series: [{
        nom: 'Demandes',
        valeurs: t ? [t.nonAffectees, t.enTraitement, t.complementsRequis, t.valideesPeriode, t.rejeteesPeriode] : [0, 0, 0, 0, 0],
        couleurs: ['jaune', 'bleu', 'orange', 'accent', 'rouge'] as ('jaune' | 'bleu' | 'orange' | 'accent' | 'rouge')[],
      }],
    };
  });
  protected readonly chargeLibelles = computed(() => (this.tableau()?.chargeParAgent ?? []).map((a) => `${a.prenom} ${a.nom}`));
  protected readonly chargeSeries = computed(() => [{ nom: 'En cours', valeurs: (this.tableau()?.chargeParAgent ?? []).map((a) => a.demandesEnCours) }]);
  protected readonly hauteurCharge = computed(() => Math.max(150, 38 * (this.tableau()?.chargeParAgent.length ?? 0) + 40));
  protected readonly erreur = signal<string | null>(null);

  protected readonly indicateurs = computed<Indicateur[]>(() => {
    const t = this.tableau();
    if (!t) {
      return [];
    }
    const file = '/agent/demandes';
    const dec = (v: number | null, suffixe: string) => (v === null ? 'n/d' : v.toFixed(1).replace('.', ',') + suffixe);
    return [
      { icone: 'inbox', valeur: String(t.nonAffectees), libelle: 'Non affectées', teinte: 'jaune', lien: file, params: { affectation: 'NON_AFFECTEES' } },
      { icone: 'hourglass_top', valeur: String(t.enTraitement), libelle: 'En traitement', teinte: 'bleu', lien: file, params: { statut: 'EN_TRAITEMENT' } },
      { icone: 'upload_file', valeur: String(t.complementsRequis), libelle: 'En attente du citoyen', teinte: 'orange', lien: file, params: { statut: 'COMPLEMENT_REQUIS' } },
      { icone: 'alarm', valeur: String(t.enRetard), libelle: 'En retard (délai légal dépassé)', teinte: 'rouge', lien: null, params: {} },
      { icone: 'task_alt', valeur: String(t.valideesPeriode), libelle: `Validées (${t.periodeJours} j)`, teinte: 'vert', lien: file, params: { statut: 'VALIDEE' } },
      { icone: 'cancel', valeur: String(t.rejeteesPeriode), libelle: `Rejetées (${t.periodeJours} j)`, teinte: 'rouge', lien: file, params: { statut: 'REJETEE' } },
      { icone: 'schedule', valeur: dec(t.delaiMoyenJours, ' j'), libelle: 'Délai moyen de traitement', teinte: 'bleu', lien: null, params: {} },
      { icone: 'percent', valeur: dec(t.tauxRejetPourcent, ' %'), libelle: 'Taux de rejet', teinte: 'orange', lien: null, params: {} },
    ];
  });

  constructor() {
    this.charger();
  }

  protected changerPeriode(jours: number): void {
    this.jours.set(jours);
    this.charger();
  }

  /** Largeur de la barre, proportionnelle à l'agent le plus chargé. */
  protected largeur(valeur: number): number {
    const max = Math.max(1, ...(this.tableau()?.chargeParAgent.map((a) => a.demandesEnCours) ?? [1]));
    return Math.round((valeur / max) * 100);
  }

  private charger(): void {
    this.erreur.set(null);
    this.api.tableauChef(this.jours()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (t) => this.tableau.set(t),
      error: (err: unknown) => this.erreur.set(lireErreur(err).message),
    });
  }
}
