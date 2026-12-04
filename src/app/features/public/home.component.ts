import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { forkJoin } from 'rxjs';
import { FAQ } from '../../core/config/faq';
import { Categorie, ServiceMunicipal } from '../../core/models/api.models';
import { CatalogueService } from '../../core/services/catalogue.service';
import { lireErreur } from '../../core/util/api-error';
import { AssistanceComponent } from '../../shared/assistance.component';
import { FcfaPipe } from '../../shared/fcfa.pipe';
import { IllustrationComponent } from '../../shared/illustration.component';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, MatExpansionModule, FcfaPipe, IllustrationComponent, AssistanceComponent],
  template: `
    <section class="hero">
      <div class="container hero-grille">
        <div class="hero-texte">
          <h1>Trouvez vos démarches municipales sans vous déplacer</h1>
          <form class="recherche" (submit)="rechercher($event, q.value)" role="search">
            <input #q type="search" name="q" autocomplete="off" aria-label="Rechercher une démarche"
                   placeholder="Rechercher une démarche (ex : acte de naissance, certificat)" />
            <button class="btn btn-yellow" type="submit">Rechercher</button>
          </form>
          <p class="sous-titre">Déposez votre demande en ligne, suivez-la et récupérez votre document, sans faire la queue.</p>
        </div>
        <app-illustration class="hero-art" />
      </div>
    </section>

    <section class="container section">
      <div class="pills" role="tablist">
        <button type="button" role="tab" [class.actif]="onglet() === 'demarches'" (click)="onglet.set('demarches')">Démarches</button>
        <button type="button" role="tab" [class.actif]="onglet() === 'categories'" (click)="onglet.set('categories')">Catégories</button>
      </div>

      @if (chargement()) {
        <div class="spinner" role="status" aria-label="Chargement"></div>
      } @else if (erreur()) {
        <p class="alert alert-error">{{ erreur() }}</p>
      } @else if (onglet() === 'demarches') {
        <p class="compte"><mat-icon>check_circle</mat-icon> Démarches disponibles ({{ total() }})</p>
        @if (services().length === 0) {
          <p class="vide">Aucune démarche n'est encore publiée.</p>
        }
        <div class="grille-cartes">
          @for (s of services(); track s.id) {
            <a class="carte-service" [routerLink]="['/demarches', s.id]">
              <mat-icon class="icone">description</mat-icon>
              <h3>{{ s.nom }}</h3>
              <p class="meta">{{ s.tarif | fcfa }}@if (s.delaiLegal) { · {{ s.delaiLegal }} jour(s) }</p>
              <span class="plus">Voir plus</span>
            </a>
          }
        </div>
        @if (total() > services().length) {
          <p class="centre"><a class="btn btn-outline" routerLink="/demarches">Voir toutes les démarches</a></p>
        }
      } @else {
        <div class="grille-cartes">
          @for (c of categories(); track c.id) {
            <a class="carte-service" routerLink="/demarches" [queryParams]="{ categorieId: c.id }">
              <mat-icon class="icone">folder_open</mat-icon>
              <h3>{{ c.nom }}</h3>
              <span class="plus">Voir les démarches</span>
            </a>
          }
        </div>
      }
    </section>

    <section class="section alt">
      <div class="container">
        <h2 class="centre">Comment ça marche ?</h2>
        <ol class="etapes">
          @for (e of etapes; track e.titre) {
            <li class="etape">
              <span class="num">{{ $index + 1 }}</span>
              <mat-icon>{{ e.icone }}</mat-icon>
              <h3>{{ e.titre }}</h3>
              <p>{{ e.texte }}</p>
            </li>
          }
        </ol>
      </div>
    </section>

    <section class="container section">
      <h2>Assistance en ligne</h2>
      <app-assistance />
      <div class="faq">
        <div>
          <p class="etiquette"><span class="point"></span> FAQ</p>
          <h2>Trouvez <mark>rapidement</mark> des réponses à vos interrogations</h2>
          <mat-accordion>
            @for (q of faq; track q.question) {
              <mat-expansion-panel>
                <mat-expansion-panel-header><mat-panel-title>{{ q.question }}</mat-panel-title></mat-expansion-panel-header>
                <p>{{ q.reponse }}</p>
              </mat-expansion-panel>
            }
          </mat-accordion>
          <p class="plus-aide"><a routerLink="/aide">Toute l'aide et les contacts</a></p>
        </div>
        <div class="faq-art" aria-hidden="true">?</div>
      </div>
    </section>
  `,
  styles: [`
    .hero { background: radial-gradient(ellipse at 30% 40%, color-mix(in srgb, var(--c-green) 86%, #ffffff) 0%, var(--c-green) 55%, var(--c-green-dark) 100%); color: #fff; overflow: hidden; }
    .hero-grille { display: grid; grid-template-columns: 1.2fr 1fr; align-items: center; gap: 24px; min-height: 480px; padding-block: 40px; }
    .hero-texte h1 { color: #fff; font-size: clamp(1.9rem, 4vw, 3rem); }
    .recherche { display: flex; gap: 8px; max-width: 640px; padding: 6px; border-radius: 999px; background: var(--c-card); }
    .recherche input { flex: 1; min-width: 0; padding: 0 18px; border: 0; background: transparent; font: inherit; color: var(--c-ink); }
    .recherche input:focus { outline: none; }
    .recherche .btn { border-radius: 999px; }
    .sous-titre { margin-top: 18px; max-width: 560px; opacity: .92; }
    .hero-art { max-width: 420px; justify-self: end; }
    @media (max-width: 860px) { .hero-grille { grid-template-columns: 1fr; min-height: 0; } .hero-art { display: none; } .recherche { flex-direction: column; border-radius: 22px; } .recherche input { min-height: 46px; } }
    .section { padding-block: 44px; }
    .section.alt { background: var(--c-surface); }
    .compte { display: inline-flex; align-items: center; gap: 8px; margin: 26px 0 18px; padding: 8px 18px; border: 1px solid var(--c-green); border-radius: 999px; background: var(--c-mint); font-weight: 500; }
    .compte mat-icon { color: var(--c-green); }
    .grille-cartes { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 18px; margin-top: 8px; }
    .carte-service { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 26px 18px 20px; border: 1px solid transparent; border-radius: 18px; background: var(--c-surface); color: var(--c-ink); text-align: center; text-decoration: none; transition: border-color .15s, box-shadow .15s; }
    .carte-service:hover { border-color: var(--c-green); box-shadow: 0 6px 18px color-mix(in srgb, var(--c-green) 14%, transparent); }
    .carte-service .icone { width: 56px; height: 56px; font-size: 48px; color: var(--c-ink); }
    .carte-service h3 { margin: 8px 0 4px; font-size: 1.05rem; }
    .meta { margin: 0 0 10px; color: var(--c-muted); font-size: .92rem; }
    .plus { margin-top: auto; color: var(--c-green); font-weight: 600; }
    .etapes { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 20px; margin: 28px 0 0; padding: 0; list-style: none; }
    .etape { position: relative; padding: 24px 22px; border-radius: 18px; background: var(--c-card); text-align: center; }
    .etape mat-icon { width: 44px; height: 44px; font-size: 40px; color: var(--c-green); }
    .etape h3 { margin: 8px 0 6px; font-size: 1.05rem; }
    .etape p { margin: 0; color: var(--c-muted); font-size: .95rem; }
    .num { position: absolute; top: 12px; left: 14px; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--c-yellow); font-weight: 700; font-size: .9rem; }
    .faq { display: grid; grid-template-columns: 1.6fr 1fr; gap: 32px; margin-top: 48px; align-items: start; }
    .etiquette { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; color: var(--c-green); font-weight: 600; }
    .point { width: 9px; height: 9px; border-radius: 50%; background: var(--c-green); }
    .faq h2 { margin-bottom: 20px; }
    .plus-aide { margin-top: 16px; }
    .faq-art { display: grid; place-items: center; min-height: 340px; border-radius: 22px; background: var(--c-green); color: rgba(255, 255, 255, .22); font-size: 14rem; font-weight: 700; line-height: 1; }
    @media (max-width: 860px) { .faq { grid-template-columns: 1fr; } .faq-art { display: none; } }
  `],
})
export class HomeComponent {
  private readonly catalogue = inject(CatalogueService);
  private readonly router = inject(Router);

  protected readonly onglet = signal<'demarches' | 'categories'>('demarches');
  protected readonly services = signal<ServiceMunicipal[]>([]);
  protected readonly total = signal(0);
  protected readonly categories = signal<Categorie[]>([]);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);
  protected readonly faq = FAQ.slice(0, 4);

  protected readonly etapes = [
    { icone: 'person_add', titre: 'Créez votre compte', texte: 'Quelques informations suffisent pour accéder à votre espace personnel.' },
    { icone: 'search', titre: 'Choisissez une démarche', texte: 'Consultez les frais, le délai et les pièces à fournir avant de commencer.' },
    { icone: 'upload_file', titre: 'Remplissez et joignez vos pièces', texte: 'Complétez le formulaire et téléversez vos justificatifs, puis envoyez votre demande.' },
    { icone: 'task_alt', titre: 'Suivez et récupérez', texte: "Suivez l'avancement, échangez avec la mairie et téléchargez votre document." },
  ];

  constructor() {
    forkJoin({ page: this.catalogue.services({ taille: 8 }), categories: this.catalogue.categories() })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ({ page, categories }) => {
          this.services.set(page.contenu);
          this.total.set(page.totalElements);
          this.categories.set(categories);
          this.chargement.set(false);
        },
        error: (err: unknown) => {
          this.erreur.set(lireErreur(err).message);
          this.chargement.set(false);
        },
      });
  }

  protected rechercher(event: Event, terme: string): void {
    event.preventDefault();
    const t = terme.trim();
    void this.router.navigate(['/demarches'], { queryParams: t ? { recherche: t } : {} });
  }
}
