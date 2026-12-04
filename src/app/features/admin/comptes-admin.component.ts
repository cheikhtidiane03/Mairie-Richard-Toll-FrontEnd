import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { UtilisateurAdmin } from '../../core/models/admin.models';
import { Categorie, PageResponse, Role } from '../../core/models/api.models';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { lireErreur } from '../../core/util/api-error';

const LIBELLES_ROLE: Record<Role, string> = {
  CITOYEN: 'Citoyen', AGENT: 'Agent', CHEF_SERVICE: 'Chef de service', AGENT_ACCUEIL: "Agent d'accueil", ADMINISTRATEUR: 'Administrateur',
};
const ROLES: Role[] = ['CITOYEN', 'AGENT', 'CHEF_SERVICE', 'AGENT_ACCUEIL', 'ADMINISTRATEUR'];

interface Panneau { id: number; type: 'role' | 'categories'; }

/** Comptes : rôle, périmètre (catégories) et activation. Les comptes du personnel sont d'abord inscrits comme des comptes citoyens. */
@Component({
  selector: 'app-comptes-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <div class="container page">
      <h2>Comptes utilisateurs</h2>
      <p class="muted">Pour créer un agent, un chef de service ou un agent d'accueil : la personne s'inscrit (ou vous l'inscrivez), puis vous lui donnez ici son rôle et, pour un agent ou un chef, ses catégories.</p>

      <form class="filtres" (submit)="chercher($event)">
        <input class="input" [formControl]="recherche" placeholder="Rechercher (nom, prénom, email)" aria-label="Rechercher un compte" />
        <select class="input" #r (change)="role.set(r.value ? asRole(r.value) : null); charger(0)" aria-label="Rôle">
          <option value="">Tous les rôles</option>
          @for (ro of roles; track ro) { <option [value]="ro">{{ libelleRole(ro) }}</option> }
        </select>
        <button type="submit" class="btn btn-outline">Rechercher</button>
      </form>

      <section class="card liste" aria-live="polite">
        @if (chargement()) {
          <div class="spinner" role="status" aria-label="Chargement"></div>
        } @else if (erreur()) {
          <p class="alert alert-error">{{ erreur() }}</p>
        } @else if (resultat(); as r) {
          @for (u of r.contenu; track u.id) {
            <div class="compte">
              <div class="ligne">
                <span class="infos">
                  <strong>{{ u.prenom }} {{ u.nom }}</strong>
                  <small class="muted">{{ u.email }}@if (u.telephone) { · {{ u.telephone }} } · inscrit le {{ u.dateCreation | date: 'dd/MM/yyyy' }}</small>
                  @if (u.categories.length > 0) {
                    <span class="puces">@for (c of u.categories; track c.id) { <span class="badge badge-gris">{{ c.nom }}</span> }</span>
                  }
                </span>
                <span class="etiquettes">
                  <span class="badge badge-bleu">{{ libelleRole(u.role) }}</span>
                  @if (u.provider === 'GOOGLE') { <span class="badge badge-gris">Google</span> }
                  <span class="badge" [class]="u.actif ? 'badge-vert' : 'badge-rouge'">{{ u.actif ? 'Actif' : 'Désactivé' }}</span>
                </span>
                <span class="actions">
                  <button type="button" class="btn btn-outline btn-sm" (click)="ouvrirRole(u)">Rôle</button>
                  @if (u.role === 'AGENT' || u.role === 'CHEF_SERVICE') {
                    <button type="button" class="btn btn-outline btn-sm" (click)="ouvrirCategories(u)">Périmètre</button>
                  }
                  <button type="button" class="btn btn-outline btn-sm" (click)="basculer(u)">{{ u.actif ? 'Désactiver' : 'Activer' }}</button>
                </span>
              </div>

              @if (panneau(); as p) {
                @if (p.id === u.id) {
                  <div class="panneau">
                    @if (p.type === 'role') {
                      <label for="role-{{ u.id }}">Nouveau rôle</label>
                      <select [id]="'role-' + u.id" class="input" #nr (change)="roleChoisi.set(asRole(nr.value))">
                        @for (ro of roles; track ro) { <option [value]="ro" [selected]="ro === roleChoisi()">{{ libelleRole(ro) }}</option> }
                      </select>
                      <div class="actions-panneau">
                        <button type="button" class="btn btn-primary btn-sm" (click)="appliquerRole(u)" [disabled]="roleChoisi() === u.role || enCours()">Appliquer</button>
                        <button type="button" class="btn btn-outline btn-sm" (click)="panneau.set(null)">Annuler</button>
                      </div>
                      <p class="muted petit">La personne devra se reconnecter pour que son nouveau rôle soit pris en compte.</p>
                    } @else {
                      <p><strong>Catégories traitées par {{ u.prenom }} {{ u.nom }}</strong></p>
                      @for (c of categories(); track c.id) {
                        <label class="case"><input type="checkbox" [checked]="categoriesChoisies().includes(c.id)" (change)="basculerCategorie(c.id)" /> {{ c.nom }}</label>
                      } @empty {
                        <p class="muted">Aucune catégorie n'existe encore : créez-en dans l'onglet « Catégories ».</p>
                      }
                      <div class="actions-panneau">
                        <button type="button" class="btn btn-primary btn-sm" (click)="appliquerCategories(u)" [disabled]="enCours()">Enregistrer le périmètre</button>
                        <button type="button" class="btn btn-outline btn-sm" (click)="panneau.set(null)">Annuler</button>
                      </div>
                      <p class="muted petit">Sans catégorie, l'agent ou le chef de service ne voit aucune demande.</p>
                    }
                  </div>
                }
              }
            </div>
          } @empty {
            <p class="vide">Aucun compte ne correspond.</p>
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
    .page { padding-block: 24px 8px; }
    .filtres { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }
    .filtres .input { flex: 1; min-width: 200px; width: auto; }
    .liste { padding: 0; overflow: hidden; }
    .compte { padding: 14px 20px; border-top: 1px solid var(--c-line); }
    .compte:first-child { border-top: 0; }
    .ligne { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    .infos { flex: 1; min-width: 240px; }
    .infos small { display: block; }
    .puces { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
    .etiquettes { display: flex; flex-wrap: wrap; gap: 6px; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .panneau { margin-top: 12px; padding: 14px 16px; border: 1px solid var(--c-green); border-radius: 14px; background: var(--c-mint); }
    .panneau .input { max-width: 320px; margin: 6px 0 12px; }
    .case { display: flex; align-items: center; gap: 10px; padding: 4px 0; cursor: pointer; }
    .case input { width: 18px; height: 18px; accent-color: var(--c-green); }
    .actions-panneau { display: flex; gap: 8px; margin-top: 10px; }
    .petit { margin: 10px 0 0; font-size: .88rem; }
    .vide { margin: 20px; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 16px; border-top: 1px solid var(--c-line); }
  `],
})
export class ComptesAdminComponent {
  private readonly api = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private sequence = 0;

  protected readonly roles = ROLES;
  protected readonly recherche = new FormControl('', { nonNullable: true });
  protected readonly role = signal<Role | null>(null);
  protected readonly resultat = signal<PageResponse<UtilisateurAdmin> | null>(null);
  protected readonly categories = signal<Categorie[]>([]);
  protected readonly chargement = signal(true);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly panneau = signal<Panneau | null>(null);
  protected readonly roleChoisi = signal<Role | null>(null);
  protected readonly categoriesChoisies = signal<number[]>([]);

  constructor() {
    this.api.categories().pipe(takeUntilDestroyed()).subscribe({ next: (c) => this.categories.set(c), error: () => undefined });
    this.charger(0);
  }

  protected libelleRole(r: Role): string {
    return LIBELLES_ROLE[r];
  }

  protected asRole(valeur: string): Role {
    return valeur as Role;
  }

  protected chercher(event: Event): void {
    event.preventDefault();
    this.charger(0);
  }

  protected charger(page: number): void {
    const numero = ++this.sequence;
    this.chargement.set(true);
    this.erreur.set(null);
    this.panneau.set(null);
    this.api.utilisateurs(this.recherche.value, this.role(), page, 15).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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

  protected ouvrirRole(u: UtilisateurAdmin): void {
    this.roleChoisi.set(u.role);
    this.panneau.set({ id: u.id, type: 'role' });
  }

  protected ouvrirCategories(u: UtilisateurAdmin): void {
    this.categoriesChoisies.set(u.categories.map((c) => c.id));
    this.panneau.set({ id: u.id, type: 'categories' });
  }

  protected basculerCategorie(id: number): void {
    this.categoriesChoisies.update((l) => (l.includes(id) ? l.filter((c) => c !== id) : [...l, id]));
  }

  protected appliquerRole(u: UtilisateurAdmin): void {
    const role = this.roleChoisi();
    if (role) {
      this.executer(this.api.changerRole(u.id, role), 'Rôle modifié.');
    }
  }

  protected appliquerCategories(u: UtilisateurAdmin): void {
    this.executer(this.api.definirCategories(u.id, this.categoriesChoisies()), 'Périmètre enregistré.');
  }

  protected basculer(u: UtilisateurAdmin): void {
    this.executer(this.api.basculerCompte(u.id, !u.actif), u.actif ? 'Compte désactivé.' : 'Compte activé.');
  }

  private executer(appel: ReturnType<AdminService['changerRole']>, message: string): void {
    this.enCours.set(true);
    appel.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (maj) => {
        this.enCours.set(false);
        this.panneau.set(null);
        this.toast.succes(message);
        this.resultat.update((r) => (r ? { ...r, contenu: r.contenu.map((x) => (x.id === maj.id ? maj : x)) } : r));
      },
      error: (err: unknown) => {
        this.enCours.set(false);
        this.toast.erreur(lireErreur(err).message);
      },
    });
  }
}
