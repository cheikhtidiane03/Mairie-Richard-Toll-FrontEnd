import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ChampFormulaire, ServiceMunicipal } from '../../core/models/api.models';
import { CatalogueService } from '../../core/services/catalogue.service';
import { lireErreur } from '../../core/util/api-error';
import { FcfaPipe } from '../../shared/fcfa.pipe';
import { MaillonFil, PageHeroComponent } from '../../shared/page-hero.component';

/** Fiche d'une démarche : frais, délai, pièces à fournir, informations demandées. */
@Component({
  selector: 'app-service-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, PageHeroComponent, FcfaPipe],
  template: `
    @if (chargement()) {
      <div class="container"><div class="spinner" role="status" aria-label="Chargement"></div></div>
    } @else if (erreur()) {
      <div class="container erreur">
        <p class="alert alert-error">{{ erreur() }}</p>
        <a routerLink="/demarches" class="btn btn-outline">Retour aux démarches</a>
      </div>
    } @else if (service(); as s) {
      <app-page-hero [titre]="s.nom" [fil]="fil()" />
      <div class="container detail">
        <div class="principal">
          @if (s.description) { <p class="intro">{{ s.description }}</p> }

          <section class="card bloc">
            <h2>Documents à fournir</h2>
            @if (pieces().length === 0) {
              <p class="muted">Aucune pièce justificative n'est demandée pour cette démarche.</p>
            }
            <ul class="liste">
              @for (p of pieces(); track p.id) {
                <li>
                  <mat-icon>task_alt</mat-icon>
                  <span>{{ p.libelle }} @if (!p.obligatoire) { <em>(facultatif)</em> }
                    @if (p.aide) { <small>{{ p.aide }}</small> }</span>
                </li>
              }
            </ul>
          </section>

          @if (infos().length > 0) {
            <section class="card bloc">
              <h2>Informations à renseigner</h2>
              <ul class="liste">
                @for (c of infos(); track c.id) {
                  <li><mat-icon>edit_note</mat-icon><span>{{ c.libelle }} @if (!c.obligatoire) { <em>(facultatif)</em> }</span></li>
                }
              </ul>
            </section>
          }
        </div>

        <aside class="resume">
          <div class="infos-cle">
            <p><mat-icon>payments</mat-icon> <strong>Coût :</strong> {{ s.tarif | fcfa }}</p>
            <p><mat-icon>schedule</mat-icon> <strong>Délai :</strong> {{ s.delaiLegal ? s.delaiLegal + ' jour(s)' : 'Non précisé' }}</p>
            @if (s.categorie) { <p><mat-icon>folder_open</mat-icon> <strong>Catégorie :</strong> {{ s.categorie }}</p> }
          </div>

          @if (auth.role() === 'CITOYEN') {
            <a class="btn btn-primary btn-block" [routerLink]="['/espace/nouvelle-demande', s.id]">
              Faire la démarche <mat-icon>arrow_forward</mat-icon>
            </a>
          } @else if (!auth.estConnecte()) {
            <a class="btn btn-primary btn-block" routerLink="/connexion" [queryParams]="{ returnUrl: cible() }">Se connecter pour faire la démarche</a>
            <p class="note muted">Pas encore de compte ? <a routerLink="/inscription">Créez-le en quelques minutes</a>.</p>
          } @else {
            <p class="alert alert-info">Les démarches sont réservées aux comptes citoyens.</p>
          }
        </aside>
      </div>
    }
  `,
  styles: [`
    .erreur { padding-block: 40px; }
    .detail { display: grid; grid-template-columns: 1fr 340px; gap: 32px; align-items: start; padding-block: 32px; }
    .intro { font-size: 1.1rem; }
    .bloc { margin-bottom: 20px; }
    .bloc h2 { font-size: 1.3rem; }
    .liste { margin: 0; padding: 0; list-style: none; }
    .liste li { display: flex; gap: 10px; padding: 8px 0; }
    .liste mat-icon { color: var(--c-green); }
    .liste small { display: block; color: var(--c-muted); }
    .liste em { color: var(--c-muted); font-style: normal; }
    .resume { position: sticky; top: 96px; padding: 20px; border: 1px solid var(--c-line); border-radius: var(--radius-lg); background: var(--c-card); }
    .infos-cle { margin-bottom: 18px; padding: 14px 16px; border: 1px solid var(--c-green); border-radius: 14px; background: var(--c-mint); }
    .infos-cle p { display: flex; align-items: center; gap: 8px; margin: 6px 0; }
    .note { margin: 12px 0 0; font-size: .95rem; text-align: center; }
    @media (max-width: 900px) { .detail { grid-template-columns: 1fr; } .resume { position: static; order: -1; } }
  `],
})
export class ServiceDetailComponent {
  private readonly catalogue = inject(CatalogueService);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  protected readonly auth = inject(AuthService);

  protected readonly service = signal<ServiceMunicipal | null>(null);
  protected readonly champs = signal<ChampFormulaire[]>([]);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);

  protected readonly pieces = computed(() => this.champs().filter((c) => c.type === 'FICHIER'));
  protected readonly infos = computed(() => this.champs().filter((c) => c.type !== 'FICHIER'));
  protected readonly cible = computed(() => '/espace/nouvelle-demande/' + this.id);
  protected readonly fil = computed<MaillonFil[]>(() => [
    { label: 'Les démarches', lien: '/demarches' },
    { label: this.service()?.nom ?? '' },
  ]);

  constructor() {
    forkJoin({ service: this.catalogue.service(this.id), champs: this.catalogue.formulaire(this.id) })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ({ service, champs }) => {
          this.service.set(service);
          this.champs.set(champs);
          this.chargement.set(false);
        },
        error: (err: unknown) => {
          this.erreur.set(lireErreur(err).message);
          this.chargement.set(false);
        },
      });
  }
}
