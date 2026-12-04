import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { APP_CONFIG } from '../../core/config/app-config';
import { DemandeResume } from '../../core/models/api.models';
import { EscaladeReponse } from '../../core/models/chatbot.models';
import { AssistantControleService } from '../../core/services/assistant-controle.service';
import { ChatbotService } from '../../core/services/chatbot.service';
import { CitoyenService } from '../../core/services/citoyen.service';
import { lireErreur } from '../../core/util/api-error';
import { LONGUEUR_MAX_QUESTION, contactAffiche, questionValide } from '../../core/util/chatbot-texte';

interface Bulle { role: 'utilisateur' | 'assistant'; texte: string; sources?: string[]; erreur?: boolean; }

const CLE = 'mairie.assistant.conversation';
const BIENVENUE =
  'Bonjour ! Je suis l’assistant de la mairie de Richard-Toll. Posez-moi vos questions sur les démarches : documents à fournir, frais, délais, suivi d’une demande. ' +
  'Mes réponses sont automatiques et peuvent être imprécises ; pour un cas particulier, je vous orienterai vers la mairie. N’indiquez pas d’informations personnelles sensibles.';

function lireMemoire(): string | null {
  try { return sessionStorage.getItem(CLE); } catch { return null; }
}
function ecrireMemoire(id: string | null): void {
  try { if (id) { sessionStorage.setItem(CLE, id); } else { sessionStorage.removeItem(CLE); } } catch { /* stockage indisponible */ }
}

/** Fenêtre de discussion avec l'assistant virtuel, ouverte depuis le bouton en bas à droite de chaque page. */
@Component({
  selector: 'app-assistant-widget',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule],
  template: `
    <div class="assistant">
      @if (ouvert()) {
        <section class="panneau" role="dialog" aria-label="Assistant virtuel de la mairie" (keydown.escape)="fermer()">
          <header class="tete">
            <span class="titre"><mat-icon>smart_toy</mat-icon> Assistant de la mairie</span>
            <span class="boutons">
              <button type="button" class="icone" (click)="nouvelleConversation()" aria-label="Nouvelle conversation" title="Nouvelle conversation"><mat-icon>restart_alt</mat-icon></button>
              <button type="button" class="icone" (click)="fermer()" aria-label="Fermer l’assistant" title="Fermer"><mat-icon>close</mat-icon></button>
            </span>
          </header>

          <div #fil class="fil" role="log" aria-live="polite" aria-relevant="additions">
            @for (b of bulles(); track $index) {
              <div class="bulle" [class.utilisateur]="b.role === 'utilisateur'" [class.erreur]="b.erreur">
                <p>{{ b.texte }}</p>
                @if (b.sources && b.sources.length > 0) { <small class="sources">Source : {{ b.sources.join(', ') }}</small> }
              </div>
            }
            @if (enCours()) {
              <div class="bulle"><span class="points" role="status" aria-label="L’assistant écrit"><i></i><i></i><i></i></span></div>
            }
            @if (suggestionsVisibles()) {
              <div class="suggestions">
                @for (s of suggestions; track s) { <button type="button" class="puce" (click)="envoyer(s)">{{ s }}</button> }
              </div>
            }
            @if (suggereEscalade() && !escaladeOuverte()) {
              <div class="escalade-offre">
                <button type="button" class="btn btn-outline btn-sm" (click)="ouvrirEscalade()"><mat-icon>support_agent</mat-icon> Parler à la mairie</button>
              </div>
            }
          </div>

          @if (escaladeOuverte()) {
            <div class="escalade">
              @if (escaladeResultat(); as r) {
                <p class="consigne">{{ r.consigne }}</p>
                <ul class="contact">
                  <li><mat-icon>call</mat-icon> {{ contact().telephone }}</li>
                  <li><mat-icon>mail</mat-icon> {{ contact().email }}</li>
                  <li><mat-icon>schedule</mat-icon> {{ contact().horaires }}</li>
                </ul>
                <button type="button" class="btn btn-outline btn-sm" (click)="fermerEscalade()">Retour à la discussion</button>
              } @else {
                <h3>Parler à la mairie</h3>
                @if (escaladeErreur()) { <p class="alert alert-error" role="alert">{{ escaladeErreur() }}</p> }
                <form (submit)="escalader($event)" novalidate>
                  <label for="esc-message">Votre message</label>
                  <textarea id="esc-message" class="input" rows="3" maxlength="1000" [formControl]="escaladeMessage" placeholder="Décrivez votre demande (5 caractères minimum)"></textarea>
                  @if (mesDemandes().length > 0) {
                    <label for="esc-demande">Joindre à une de mes demandes (facultatif)</label>
                    <select id="esc-demande" class="input" #d (change)="escaladeDemande.set(d.value ? +d.value : null)">
                      <option value="">Aucune : afficher les coordonnées de la mairie</option>
                      @for (m of mesDemandes(); track m.id) { <option [value]="m.id">N° {{ m.id }} : {{ m.serviceNom }}</option> }
                    </select>
                  }
                  <div class="actions">
                    <button type="submit" class="btn btn-primary btn-sm" [disabled]="escaladeMessage.invalid || escaladeEnCours()">Envoyer</button>
                    <button type="button" class="btn btn-outline btn-sm" (click)="fermerEscalade()">Annuler</button>
                  </div>
                </form>
              }
            </div>
          } @else {
            <form class="saisie" (submit)="soumettre($event)" novalidate>
              <textarea #champ class="input" rows="1" [maxLength]="max" [formControl]="saisie" placeholder="Posez votre question…" aria-label="Votre question"
                        (keydown.enter)="toucheEntree($event)"></textarea>
              <button type="submit" class="envoi" [disabled]="enCours() || saisie.invalid || saisie.value.trim() === ''" aria-label="Envoyer"><mat-icon>send</mat-icon></button>
            </form>
            <p class="pied">
              <span>{{ saisie.value.length }}/{{ max }}</span>
              <button type="button" class="lien" (click)="ouvrirEscalade()">Parler à la mairie</button>
            </p>
          }
        </section>
      }

      <button #lanceur type="button" class="lanceur" (click)="basculer()" [attr.aria-expanded]="ouvert()"
              [attr.aria-label]="ouvert() ? 'Fermer l’assistant virtuel' : 'Ouvrir l’assistant virtuel'">
        <mat-icon>{{ ouvert() ? 'close' : 'chat' }}</mat-icon>
        @if (!ouvert()) { <span class="etiquette">Assistant</span> }
      </button>
    </div>
  `,
  styles: [`
    .assistant { position: fixed; right: 20px; bottom: 20px; z-index: 60; display: flex; flex-direction: column; align-items: flex-end; gap: 12px; }
    .lanceur { display: inline-flex; align-items: center; gap: 8px; min-height: 54px; padding: 0 20px; border: 0; border-radius: 999px; background: var(--c-green); color: #fff; font: inherit; font-weight: 600; box-shadow: 0 6px 20px rgba(0, 0, 0, .25); cursor: pointer; }
    .lanceur:hover { background: var(--c-green-dark); }
    .panneau { display: flex; flex-direction: column; width: min(390px, calc(100vw - 24px)); height: min(580px, calc(100vh - 110px)); overflow: hidden; border: 1px solid var(--c-line); border-radius: 20px; background: var(--c-card); box-shadow: 0 10px 36px rgba(0, 0, 0, .28); }
    .tete { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px 12px 18px; background: var(--c-green); color: #fff; }
    .titre { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; }
    .boutons { display: flex; gap: 4px; }
    .icone { display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: 10px; background: transparent; color: #fff; cursor: pointer; }
    .icone:hover { background: rgba(255, 255, 255, .18); }
    .fil { flex: 1; display: flex; flex-direction: column; gap: 10px; padding: 14px; overflow-y: auto; background: var(--c-surface); }
    .bulle { align-self: flex-start; max-width: 88%; padding: 10px 14px; border-radius: 16px 16px 16px 4px; background: var(--c-card); border: 1px solid var(--c-line); }
    .bulle.utilisateur { align-self: flex-end; border-radius: 16px 16px 4px 16px; background: var(--c-mint); border-color: var(--c-mint-strong); }
    .bulle.erreur { background: var(--c-red-soft); border-color: var(--c-red); }
    .bulle p { margin: 0; white-space: pre-wrap; word-break: break-word; }
    .sources { display: block; margin-top: 6px; color: var(--c-muted); font-size: .8rem; }
    .points { display: inline-flex; gap: 4px; padding: 4px 2px; }
    .points i { width: 8px; height: 8px; border-radius: 50%; background: var(--c-muted); animation: rebond 1s infinite ease-in-out; }
    .points i:nth-child(2) { animation-delay: .15s; }
    .points i:nth-child(3) { animation-delay: .3s; }
    @keyframes rebond { 0%, 80%, 100% { opacity: .3; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-3px); } }
    @media (prefers-reduced-motion: reduce) { .points i { animation: none; opacity: .7; } }
    .suggestions { display: flex; flex-wrap: wrap; gap: 8px; }
    .puce { padding: 8px 14px; border: 1px solid var(--c-green); border-radius: 999px; background: var(--c-card); color: var(--c-accent-text); font: inherit; font-size: .9rem; cursor: pointer; text-align: left; }
    .puce:hover { background: var(--c-mint); }
    .escalade-offre { align-self: flex-start; }
    .saisie { display: flex; align-items: flex-end; gap: 8px; padding: 10px 12px 4px; border-top: 1px solid var(--c-line); }
    .saisie textarea { flex: 1; min-height: 44px; max-height: 110px; padding: 10px 14px; resize: none; }
    .envoi { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: var(--c-green); color: #fff; cursor: pointer; }
    .envoi:disabled { background: var(--c-line); color: var(--c-muted); cursor: not-allowed; }
    .pied { display: flex; justify-content: space-between; margin: 0; padding: 4px 16px 10px; color: var(--c-muted); font-size: .82rem; }
    .lien { padding: 0; border: 0; background: none; color: var(--c-accent-text); font: inherit; font-weight: 600; text-decoration: underline; cursor: pointer; }
    .escalade { padding: 14px 16px; border-top: 1px solid var(--c-line); overflow-y: auto; max-height: 55%; }
    .escalade h3 { margin: 0 0 8px; font-size: 1.05rem; }
    .escalade label { display: block; margin: 8px 0 4px; color: var(--c-muted); font-size: .9rem; }
    .escalade .actions { display: flex; gap: 8px; margin-top: 10px; }
    .consigne { margin: 0 0 10px; }
    .contact { margin: 0 0 12px; padding: 0; list-style: none; }
    .contact li { display: flex; align-items: center; gap: 8px; padding: 3px 0; }
    @media (max-width: 560px) { .assistant { right: 12px; bottom: 12px; } .etiquette { display: none; } .lanceur { padding: 0 15px; } }
  `],
})
export class AssistantWidgetComponent {
  private readonly api = inject(ChatbotService);
  private readonly citoyen = inject(CitoyenService);
  private readonly auth = inject(AuthService);
  private readonly controle = inject(AssistantControleService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fil = viewChild<ElementRef<HTMLElement>>('fil');
  private readonly champ = viewChild<ElementRef<HTMLTextAreaElement>>('champ');
  private readonly lanceur = viewChild<ElementRef<HTMLButtonElement>>('lanceur');
  private restaure = false;

  protected readonly max = LONGUEUR_MAX_QUESTION;
  protected readonly suggestions = ['Comment déposer une demande ?', 'Quels documents faut-il fournir ?', 'Comment payer les frais ?', 'Comment suivre ma demande ?'];
  protected readonly ouvert = signal(false);
  protected readonly bulles = signal<Bulle[]>([{ role: 'assistant', texte: BIENVENUE }]);
  protected readonly conversationId = signal<string | null>(lireMemoire());
  protected readonly enCours = signal(false);
  protected readonly suggereEscalade = signal(false);
  protected readonly saisie = new FormControl('', { nonNullable: true, validators: [Validators.maxLength(LONGUEUR_MAX_QUESTION)] });
  protected readonly suggestionsVisibles = computed(() => this.bulles().length <= 1 && !this.enCours());

  protected readonly escaladeOuverte = signal(false);
  protected readonly escaladeEnCours = signal(false);
  protected readonly escaladeErreur = signal<string | null>(null);
  protected readonly escaladeResultat = signal<EscaladeReponse | null>(null);
  protected readonly escaladeDemande = signal<number | null>(null);
  protected readonly mesDemandes = signal<DemandeResume[]>([]);
  protected readonly escaladeMessage = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5), Validators.maxLength(1000)] });
  protected readonly contact = computed(() => contactAffiche(this.escaladeResultat()?.contact ?? null, APP_CONFIG.contact));

  constructor() {
    // Une autre page (l'aide, par exemple) peut demander l'ouverture
    effect(() => {
      if (this.controle.demandes() > 0) {
        untracked(() => this.ouvrir());
      }
    });
  }

  protected basculer(): void {
    if (this.ouvert()) { this.fermer(); } else { this.ouvrir(); }
  }

  private ouvrir(): void {
    this.ouvert.set(true);
    if (!this.restaure) {
      this.restaure = true;
      this.restaurer();
    }
    this.defiler();
    setTimeout(() => this.champ()?.nativeElement.focus());
  }

  protected fermer(): void {
    this.ouvert.set(false);
    setTimeout(() => this.lanceur()?.nativeElement.focus());
  }

  protected nouvelleConversation(): void {
    ecrireMemoire(null);
    this.conversationId.set(null);
    this.bulles.set([{ role: 'assistant', texte: BIENVENUE }]);
    this.suggereEscalade.set(false);
    this.fermerEscalade();
    this.saisie.reset('');
    setTimeout(() => this.champ()?.nativeElement.focus());
  }

  protected soumettre(event: Event): void {
    event.preventDefault();
    this.envoyer(this.saisie.value);
  }

  /** Entrée envoie la question ; Maj + Entrée passe à la ligne. */
  protected toucheEntree(event: Event): void {
    if (!(event as KeyboardEvent).shiftKey) {
      event.preventDefault();
      this.envoyer(this.saisie.value);
    }
  }

  protected envoyer(texte: string): void {
    const question = questionValide(texte);
    if (!question || this.enCours()) {
      return;
    }
    this.bulles.update((b) => [...b, { role: 'utilisateur', texte: question }]);
    this.saisie.reset('');
    this.enCours.set(true);
    this.suggereEscalade.set(false);
    this.defiler();
    this.api.envoyer(question, this.conversationId()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.conversationId.set(r.conversationId);
        ecrireMemoire(r.conversationId);
        this.bulles.update((b) => [...b, { role: 'assistant', texte: r.reponse, sources: r.sources }]);
        this.suggereEscalade.set(r.suggereEscalade);
        this.enCours.set(false);
        this.defiler();
      },
      error: (err: unknown) => {
        const e = lireErreur(err);
        const indisponible = e.statut === 503 || e.statut === 0;
        this.bulles.update((b) => [...b, {
          role: 'assistant', erreur: true,
          texte: indisponible ? 'L’assistant est momentanément indisponible. Vous pouvez contacter la mairie directement.' : e.message,
        }]);
        this.suggereEscalade.set(indisponible);
        this.enCours.set(false);
        this.defiler();
      },
    });
  }

  // ---------------------------------------------------------------- parler à la mairie
  protected ouvrirEscalade(): void {
    this.escaladeErreur.set(null);
    if (this.conversationId() === null) {
      // Pas encore d'échange : on donne seulement les coordonnées de la mairie
      this.escaladeResultat.set({
        transmis: false, demandeId: null, contact: { telephone: null, email: null, horaires: null },
        consigne: 'Pour parler à un agent, utilisez les coordonnées ci-dessous ou rendez-vous au guichet de la mairie.',
      });
      this.escaladeOuverte.set(true);
      return;
    }
    this.escaladeResultat.set(null);
    const derniere = [...this.bulles()].reverse().find((b) => b.role === 'utilisateur');
    this.escaladeMessage.setValue(derniere && derniere.texte.length >= 5 ? derniere.texte : '');
    this.escaladeOuverte.set(true);
    if (this.auth.role() === 'CITOYEN' && this.mesDemandes().length === 0) {
      this.citoyen.demandes(null, 0, 20).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        // La messagerie n'est ouverte que pour les demandes envoyées et non clôturées
        next: (p) => this.mesDemandes.set(p.contenu.filter((d) => d.statut === 'PAIEMENT_ATTENTE' || d.statut === 'EN_TRAITEMENT' || d.statut === 'COMPLEMENT_REQUIS')),
        error: () => undefined,
      });
    }
  }

  protected fermerEscalade(): void {
    this.escaladeOuverte.set(false);
    this.escaladeResultat.set(null);
    this.escaladeErreur.set(null);
    this.escaladeDemande.set(null);
  }

  protected escalader(event: Event): void {
    event.preventDefault();
    const id = this.conversationId();
    if (!id || this.escaladeMessage.invalid || this.escaladeEnCours()) {
      return;
    }
    this.escaladeEnCours.set(true);
    this.escaladeErreur.set(null);
    this.api.escalader(id, this.escaladeMessage.value.trim(), this.escaladeDemande()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.escaladeEnCours.set(false);
        this.escaladeResultat.set(r);
      },
      error: (err: unknown) => {
        this.escaladeEnCours.set(false);
        this.escaladeErreur.set(lireErreur(err).message);
      },
    });
  }

  // ---------------------------------------------------------------- interne
  private restaurer(): void {
    const id = this.conversationId();
    if (!id) {
      return;
    }
    this.api.conversation(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (c) => {
        if (c.messages.length > 0) {
          this.bulles.set([
            { role: 'assistant', texte: BIENVENUE },
            ...c.messages.map((m): Bulle => ({ role: m.role === 'UTILISATEUR' ? 'utilisateur' : 'assistant', texte: m.contenu })),
          ]);
          this.defiler();
        }
      },
      error: () => {
        // Conversation purgée ou inconnue : on repart de zéro
        ecrireMemoire(null);
        this.conversationId.set(null);
      },
    });
  }

  private defiler(): void {
    setTimeout(() => {
      const el = this.fil()?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });
  }
}
