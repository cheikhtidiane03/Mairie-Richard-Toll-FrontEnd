import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { PageResponse, StatutDemande } from '../../core/models/api.models';
import { DemandeAgentResume, FiltreAffectation } from '../../core/models/personnel.models';
import { PersonnelService } from '../../core/services/personnel.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';
import { PageHeroComponent } from '../../shared/page-hero.component';
import { StatutBadgeComponent } from '../../shared/statut-badge.component';
import { LIBELLES_STATUT } from '../../shared/statut-demande';

const STATUTS_FILE: StatutDemande[] = ['PAIEMENT_ATTENTE', 'EN_TRAITEMENT', 'COMPLEMENT_REQUIS', 'VALIDEE', 'REJETEE'];

/** File des demandes du périmètre. Les filtres vivent dans l'adresse (liens depuis les tableaux de bord). */
@Component({
  selector: 'app-file-demandes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, MatIconModule, FcfaPipe, PageHeroComponent, StatutBadgeComponent],
  template: `
    <app-page-hero titre="Demandes à traiter" [fil]="[{ label: 'Demandes' }]" />
    <div class="container page">
      <div class="barre">
        <select class="input filtre" #a (change)="changer('affectation', a.value)" aria-label="Affectation">
          <option value="" [selected]="affectation() === null">Toutes les demandes du périmètre</option>
          <option value="MOI" [selected]="affectation() === 'MOI'">Mes demandes</option>
          <option value="NON_AFFECTEES" [selected]="affectation() === 'NON_AFFECTEES'">Non affectées</option>
        </select>
        <select class="input filtre" #s (change)="changer('statut', s.value)" aria-label="Statut">
          <option value="" [selected]="statut() === null">Tous les états</option>
          @for (st of statuts; track st) { <option [value]="st" [selected]="statut() === st">{{ libelles[st] }}</option> }
        </select>
      </div>

      <section class="card liste" aria-live="polite">
        @if (chargement()) {
          <div class="spinner" role="status" aria-label="Chargement"></div>
        } @else if (erreur()) {
          <p class="alert alert-error">{{ erreur() }}</p>
        } @else if (resultat(); as r) {
          <p class="total">{{ r.totalElements }} demande(s)</p>
          @for (d of r.contenu; track d.id) {
            <a class="ligne" [routerLink]="['/agent/demandes', d.id]">
              <span class="info">
                <strong>{{ d.serviceNom }}</strong>
                <small>N° {{ d.id }} · {{ d.citoyenNom }}@if (d.dateSoumission) { · soumise le {{ d.dateSoumission | date: 'dd/MM/yyyy' }} }</small>
              </span>
              <span class="droite">
                @if (d.categorie) { <span class="badge badge-gris">{{ d.categorie }}</span> }
                <span class="agent" [class.libre]="!d.agentId">{{ d.agentNom ?? 'Non affectée' }}</span>
                <span class="montant">{{ d.montant | fcfa }}</span>
                <app-statut-badge [statut]="d.statut" />
              </span>
            </a>
          } @empty {
            <div class="vide-mini"><mat-icon>inbox</mat-icon><p>Aucune demande pour ces critères</p></div>
          }
          @if (r.totalPages > 1) {
            <nav class="pagination" aria-label="Pagination">
              <button type="button" class="btn btn-outline btn-sm" [disabled]="r.premiere" (click)="charger(r.page - 1)">Précédent</button>
              <span>Page {{ r.page + 1 }} sur {{ r.totalPages }}</span>
              <button type="button" class="btn btn-outline btn-sm" [disabled]="r.derniere" (click)="charger(r.page + 1)">Suivant</button>
            </nav>
          }
        }
      </section>
    </div>
  `,
  styles: [`
    .page { padding-block: 28px 8px; }
    .barre { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
    .filtre { width: auto; min-width: 230px; }
    .liste { padding: 0; overflow: hidden; }
    .total { margin: 0; padding: 14px 22px 8px; color: var(--c-muted); }
    .ligne { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 22px; border-top: 1px solid var(--c-line); color: var(--c-ink); text-decoration: none; }
    .ligne:hover { background: var(--c-surface); }
    .info small { display: block; color: var(--c-muted); }
    .droite { display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 10px; }
    .agent { color: var(--c-muted); font-size: .92rem; }
    .agent.libre { color: var(--c-orange); font-weight: 600; }
    .montant { min-width: 80px; text-align: right; }
    @media (max-width: 760px) { .ligne { flex-direction: column; align-items: flex-start; } .droite { justify-content: flex-start; } }
    .vide-mini { padding: 40px 20px; text-align: center; color: var(--c-muted); }
    .vide-mini mat-icon { width: 40px; height: 40px; font-size: 36px; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 16px; border-top: 1px solid var(--c-line); }
  `],
})
export class FileDemandesComponent {
  private readonly api = inject(PersonnelService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private sequence = 0;

  protected readonly statuts = STATUTS_FILE;
  protected readonly libelles = LIBELLES_STATUT;
  protected readonly statut = signal<StatutDemande | null>(null);
  protected readonly affectation = signal<FiltreAffectation | null>(null);
  protected readonly resultat = signal<PageResponse<DemandeAgentResume> | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((p) => {
      const st = p.get('statut');
      const af = p.get('affectation');
      this.statut.set(STATUTS_FILE.find((s) => s === st) ?? null);
      this.affectation.set(af === 'MOI' || af === 'NON_AFFECTEES' ? af : null);
      this.charger(0);
    });
  }

  protected changer(cle: 'statut' | 'affectation', valeur: string): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { statut: this.statut(), affectation: this.affectation(), [cle]: valeur || null },
    });
  }

  protected charger(page: number): void {
    const numero = ++this.sequence;
    this.chargement.set(true);
    this.erreur.set(null);
    this.api.lister(this.statut(), this.affectation(), page, 20).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        if (numero === this.sequence) {
          this.resultat.set(r);
          this.chargement.set(false);
        }
      },
      error: (err: unknown) => {
        if (numero === this.sequence) {
          this.erreur.set(lireErreur(err).message);
          this.chargement.set(false);
        }
      },
    });
  }
}
