import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { NonLusPersonnel, TableauBordAgent } from '../../core/models/personnel.models';
import { PersonnelService } from '../../core/services/personnel.service';
import { lireErreur } from '../../core/util/api-error';
import { GraphiqueComponent } from '../../shared/graphique.component';

interface Indicateur { icone: string; valeur: string; libelle: string; teinte: string; lien: string | null; params: Record<string, string | undefined>; }

/** Tableau de bord de l'agent : ce qui l'attend, avec des liens vers la file filtrée. */
@Component({
  selector: 'app-agent-tableau-de-bord',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, GraphiqueComponent],
  template: `
    <div class="container page">
      <h1>Bonjour {{ auth.user()?.prenom }} ! 👋</h1>
      <p class="muted sous">Votre espace de traitement des demandes</p>
      <div class="actions">
        <a class="btn btn-primary" routerLink="/agent/demandes" [queryParams]="{ affectation: 'MOI' }"><mat-icon>assignment_ind</mat-icon> Mes demandes</a>
        <a class="btn btn-outline" routerLink="/agent/demandes" [queryParams]="{ affectation: 'NON_AFFECTEES' }"><mat-icon>inbox</mat-icon> Demandes non affectées</a>
        <a class="btn btn-outline" routerLink="/agent/reclamations"><mat-icon>report</mat-icon> Réclamations</a>
      </div>

      @if (erreur()) { <p class="alert alert-error">{{ erreur() }}</p> }

      <div class="stats">
        @for (i of indicateurs(); track i.libelle) {
          @if (i.lien; as lien) {
            <a class="stat lien" [routerLink]="lien" [queryParams]="i.params">
              <span class="rond" [class]="'rond ' + i.teinte"><mat-icon>{{ i.icone }}</mat-icon></span>
              <div><strong>{{ i.valeur }}</strong><span>{{ i.libelle }}</span></div>
            </a>
          } @else {
            <div class="stat">
              <span class="rond" [class]="'rond ' + i.teinte"><mat-icon>{{ i.icone }}</mat-icon></span>
              <div><strong>{{ i.valeur }}</strong><span>{{ i.libelle }}</span></div>
            </div>
          }
        }
      </div>

      @if (tableau(); as t) {
        <section class="card activite">
          <h2>Aperçu de mon activité</h2>
          <app-graphique type="barres" titre="Aperçu de l’activité : demandes par situation" [libelles]="activite().libelles" [series]="activite().series" [hauteur]="250" />
        </section>
      }

      <section class="card">
        <h2>Messages non lus</h2>
        @if (nonLus(); as n) {
          @for (m of n.demandes; track m.demandeId) {
            <a class="message" [routerLink]="['/agent/demandes', m.demandeId]">
              <mat-icon>chat_bubble</mat-icon>
              <span>{{ m.serviceNom }} <small class="muted">· demande n° {{ m.demandeId }}</small></span>
              <span class="badge badge-orange">{{ m.nonLus }}</span>
            </a>
          } @empty {
            <p class="muted">Aucun message en attente.</p>
          }
        }
      </section>
    </div>
  `,
  styles: [`
    .page { padding-block: 36px 8px; }
    .sous { margin-bottom: 22px; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 26px; }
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
    .activite { margin-bottom: 28px; }
    .card h2 { font-size: 1.25rem; }
    .message { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid var(--c-line); color: var(--c-ink); text-decoration: none; }
    .message span:nth-child(2) { flex: 1; }
    .message:hover { color: var(--c-accent-text); }
  `],
})
export class AgentTableauDeBordComponent {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(PersonnelService);

  protected readonly tableau = signal<TableauBordAgent | null>(null);
  protected readonly activite = computed(() => {
    const t = this.tableau();
    return {
      libelles: ['En traitement', 'Compléments demandés', 'En retard', 'Validées ce mois', 'Rejetées ce mois'],
      series: [{
        nom: 'Demandes',
        valeurs: t ? [t.enTraitement, t.complementsRequis, t.enRetard, t.valideesCeMois, t.rejeteesCeMois] : [0, 0, 0, 0, 0],
        couleurs: ['bleu', 'orange', 'rouge', 'accent', 'violet'] as ('bleu' | 'orange' | 'rouge' | 'accent' | 'violet')[],
      }],
    };
  });
  protected readonly nonLus = signal<NonLusPersonnel | null>(null);
  protected readonly erreur = signal<string | null>(null);

  protected readonly indicateurs = computed<Indicateur[]>(() => {
    const t = this.tableau();
    if (!t) {
      return [];
    }
    const file = '/agent/demandes';
    return [
      { icone: 'hourglass_top', valeur: String(t.enTraitement), libelle: 'En traitement (mes demandes)', teinte: 'bleu', lien: file, params: { affectation: 'MOI', statut: 'EN_TRAITEMENT' } },
      { icone: 'upload_file', valeur: String(t.complementsRequis), libelle: 'En attente du citoyen', teinte: 'orange', lien: file, params: { affectation: 'MOI', statut: 'COMPLEMENT_REQUIS' } },
      { icone: 'alarm', valeur: String(t.enRetard), libelle: 'En retard (délai légal dépassé)', teinte: 'rouge', lien: file, params: { affectation: 'MOI' } },
      { icone: 'inbox', valeur: String(t.nonAffecteesDuPerimetre), libelle: 'Non affectées dans mon périmètre', teinte: 'jaune', lien: file, params: { affectation: 'NON_AFFECTEES' } },
      { icone: 'task_alt', valeur: String(t.valideesCeMois), libelle: 'Validées ce mois', teinte: 'vert', lien: null, params: {} },
      { icone: 'cancel', valeur: String(t.rejeteesCeMois), libelle: 'Rejetées ce mois', teinte: 'rouge', lien: null, params: {} },
      { icone: 'schedule', valeur: t.delaiMoyenJours === null ? 'n/d' : t.delaiMoyenJours.toFixed(1).replace('.', ',') + ' j', libelle: 'Délai moyen de traitement', teinte: 'bleu', lien: null, params: {} },
      { icone: 'chat_bubble', valeur: String(t.messagesNonLus), libelle: 'Messages non lus', teinte: 'jaune', lien: null, params: {} },
    ];
  });

  constructor() {
    this.api.tableauAgent().pipe(takeUntilDestroyed()).subscribe({
      next: (t) => this.tableau.set(t),
      error: (err: unknown) => this.erreur.set(lireErreur(err).message),
    });
    this.api.messagesNonLus().pipe(takeUntilDestroyed()).subscribe({
      next: (n) => this.nonLus.set(n),
      error: () => undefined,
    });
  }
}
