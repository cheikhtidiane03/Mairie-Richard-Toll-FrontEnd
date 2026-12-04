import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Audit } from '../../core/models/admin.models';
import { PageResponse } from '../../core/models/api.models';
import { AdminService } from '../../core/services/admin.service';
import { lireErreur } from '../../core/util/api-error';

/** Journal d'audit : qui a fait quoi, quand, avec quel résultat. */
@Component({
  selector: 'app-audit-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <div class="container page">
      <h2>Journal d'audit</h2>
      <p class="muted">Toutes les actions qui modifient des données sont tracées : acteur, action, résultat et adresse. Le journal est conservé selon la durée de rétention de la plateforme.</p>

      <form class="card filtres" [formGroup]="form" (submit)="chercher($event)">
        <div class="field"><label for="f-acteur">Acteur (email)</label><input id="f-acteur" class="input" formControlName="acteur" /></div>
        <div class="field">
          <label for="f-methode">Action</label>
          <select id="f-methode" class="input" formControlName="methode">
            <option value="">Toutes</option><option value="POST">POST (création)</option><option value="PUT">PUT (modification)</option>
            <option value="PATCH">PATCH (changement d'état)</option><option value="DELETE">DELETE (suppression)</option>
          </select>
        </div>
        <div class="field"><label for="f-chemin">Chemin contenant</label><input id="f-chemin" class="input" formControlName="chemin" placeholder="/api/admin" /></div>
        <div class="field"><label for="f-du">Du</label><input id="f-du" class="input" type="date" formControlName="du" /></div>
        <div class="field"><label for="f-au">Au</label><input id="f-au" class="input" type="date" formControlName="au" /></div>
        <label class="case"><input type="checkbox" formControlName="echecs" /> Échecs seulement</label>
        <div class="boutons">
          <button type="submit" class="btn btn-primary">Filtrer</button>
          <button type="button" class="btn btn-outline" (click)="reinitialiser()">Réinitialiser</button>
        </div>
      </form>

      <section class="card liste" aria-live="polite">
        @if (chargement()) {
          <div class="spinner" role="status" aria-label="Chargement"></div>
        } @else if (erreur()) {
          <p class="alert alert-error">{{ erreur() }}</p>
        } @else if (resultat(); as r) {
          <p class="total">{{ r.totalElements }} entrée(s)</p>
          <div class="defilement">
            <table class="tableau">
              <thead><tr><th>Date</th><th>Acteur</th><th>Action</th><th>Résultat</th><th>Adresse</th></tr></thead>
              <tbody>
                @for (a of r.contenu; track a.id) {
                  <tr>
                    <td class="nowrap">{{ a.dateAction | date: 'dd/MM/yyyy HH:mm:ss' }}</td>
                    <td>{{ a.acteurEmail }}<small class="muted">{{ a.acteurRole }}</small></td>
                    <td><span class="badge badge-gris">{{ a.methode }}</span> <code>{{ a.chemin }}</code></td>
                    <td><span class="badge" [class]="classeStatut(a.statut)">{{ a.statut }}</span></td>
                    <td class="nowrap">{{ a.adresseIp ?? '–' }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="5" class="vide">Aucune entrée pour ces critères.</td></tr>
                }
              </tbody>
            </table>
          </div>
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
    .page { padding-block: 24px 8px; }
    .filtres { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 0 16px; align-items: end; margin-bottom: 20px; }
    .case { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; cursor: pointer; }
    .case input { width: 18px; height: 18px; accent-color: var(--c-green); }
    .boutons { display: flex; gap: 8px; margin-bottom: 18px; }
    .liste { padding: 0; overflow: hidden; }
    .total { margin: 0; padding: 14px 20px 8px; color: var(--c-muted); }
    .defilement { overflow-x: auto; }
    .tableau { width: 100%; border-collapse: collapse; font-size: .93rem; }
    .tableau th, .tableau td { padding: 10px 14px; border-top: 1px solid var(--c-line); text-align: left; vertical-align: top; }
    .tableau th { color: var(--c-muted); font-weight: 500; }
    .tableau small { display: block; }
    .nowrap { white-space: nowrap; }
    code { word-break: break-all; font-size: .88rem; }
    .vide { text-align: center; color: var(--c-muted); padding: 28px; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 16px; border-top: 1px solid var(--c-line); }
  `],
})
export class AuditAdminComponent {
  private readonly api = inject(AdminService);
  private readonly destroyRef = inject(DestroyRef);
  private sequence = 0;

  protected readonly form = inject(FormBuilder).nonNullable.group({ acteur: [''], methode: [''], chemin: [''], du: [''], au: [''], echecs: [false] });
  protected readonly resultat = signal<PageResponse<Audit> | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);

  constructor() {
    this.charger(0);
  }

  protected chercher(event: Event): void {
    event.preventDefault();
    this.charger(0);
  }

  protected reinitialiser(): void {
    this.form.reset({ acteur: '', methode: '', chemin: '', du: '', au: '', echecs: false });
    this.charger(0);
  }

  protected classeStatut(statut: number): string {
    return statut < 300 ? 'badge-vert' : statut < 400 ? 'badge-bleu' : statut < 500 ? 'badge-orange' : 'badge-rouge';
  }

  protected charger(page: number): void {
    const numero = ++this.sequence;
    const v = this.form.getRawValue();
    this.chargement.set(true);
    this.erreur.set(null);
    this.api.audit({ acteur: v.acteur, methode: v.methode || undefined, chemin: v.chemin, du: v.du || undefined, au: v.au || undefined, echecs: v.echecs }, page, 25)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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
