import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnInit, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessageChat } from '../../core/models/demande.models';
import { EspaceMessagerie, MessagerieService } from '../../core/services/messagerie.service';
import { lireErreur } from '../../core/util/api-error';

/** Échanges avec la mairie sur une demande. Pas de temps réel : on interroge le serveur toutes les 15 secondes. */
@Component({
  selector: 'app-demande-messagerie',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="card messagerie">
      <h3>Messagerie avec la mairie</h3>
      <div #fil class="fil" role="log" aria-live="polite">
        @if (chargement()) {
          <div class="spinner" role="status" aria-label="Chargement"></div>
        } @else if (messages().length === 0) {
          <p class="muted vide-fil">Aucun message pour le moment. Écrivez le premier message ci-dessous.</p>
        }
        @for (m of messages(); track m.id) {
          <div class="bulle" [class.mien]="m.mien">
            <small class="auteur">{{ m.mien ? 'Vous' : m.auteurNom }} · {{ m.dateEnvoi | date: 'dd/MM HH:mm' }}</small>
            <p>{{ m.contenu }}</p>
          </div>
        }
      </div>

      @if (erreur()) { <p class="alert alert-error" role="alert">{{ erreur() }}</p> }

      @if (ouverte()) {
        <form class="saisie" (submit)="envoyer($event)">
          <textarea class="input" rows="2" maxlength="2000" [formControl]="texte" placeholder="Votre message…" aria-label="Votre message"></textarea>
          <button type="submit" class="btn btn-primary" [disabled]="envoi() || texte.invalid">Envoyer</button>
        </form>
      } @else {
        <p class="alert alert-info">Cette demande est clôturée : la messagerie est en lecture seule.</p>
      }
    </section>
  `,
  styles: [`
    .fil { display: flex; flex-direction: column; gap: 10px; max-height: 360px; min-height: 80px; margin-bottom: 14px; padding: 4px; overflow-y: auto; }
    .vide-fil { margin: 12px 0; text-align: center; }
    .bulle { align-self: flex-start; max-width: 85%; padding: 10px 14px; border-radius: 16px 16px 16px 4px; background: var(--c-surface); }
    .bulle.mien { align-self: flex-end; border-radius: 16px 16px 4px 16px; background: var(--c-mint); }
    .bulle p { margin: 2px 0 0; white-space: pre-wrap; word-break: break-word; }
    .auteur { color: var(--c-muted); font-size: .78rem; }
    .saisie { display: flex; gap: 10px; align-items: flex-end; }
    .saisie textarea { resize: vertical; }
  `],
})
export class DemandeMessagerieComponent implements OnInit {
  readonly demandeId = input.required<number>();
  /** Citoyen ou personnel : les routes de l'API diffèrent. */
  readonly espace = input<EspaceMessagerie>('citoyen');
  /** Faux quand la demande est clôturée : on peut relire, plus écrire. */
  readonly ouverte = input(true);

  private readonly api = inject(MessagerieService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fil = viewChild<ElementRef<HTMLElement>>('fil');

  protected readonly messages = signal<MessageChat[]>([]);
  protected readonly chargement = signal(true);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly texte = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(2000)] });

  ngOnInit(): void {
    this.rafraichir(true);
    const minuteur = setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.rafraichir(false);
      }
    }, 15_000);
    this.destroyRef.onDestroy(() => clearInterval(minuteur));
  }

  protected envoyer(event: Event): void {
    event.preventDefault();
    const contenu = this.texte.value.trim();
    if (!contenu || this.envoi()) {
      return;
    }
    this.envoi.set(true);
    this.erreur.set(null);
    this.api.envoyer(this.demandeId(), contenu, this.espace()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (m) => {
        this.envoi.set(false);
        this.texte.reset('');
        this.ajouter([m]);
      },
      error: (err: unknown) => {
        this.envoi.set(false);
        this.erreur.set(lireErreur(err).message);
      },
    });
  }

  private rafraichir(premiere: boolean): void {
    const dernier = this.messages().at(-1)?.id ?? 0;
    this.api.lire(this.demandeId(), dernier, 100, this.espace()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (nouveaux) => {
        this.chargement.set(false);
        this.ajouter(nouveaux);
      },
      error: (err: unknown) => {
        this.chargement.set(false);
        if (premiere) {
          this.erreur.set(lireErreur(err).message);
        }
      },
    });
  }

  private ajouter(nouveaux: MessageChat[]): void {
    const connus = new Set(this.messages().map((m) => m.id));
    const aAjouter = nouveaux.filter((m) => !connus.has(m.id));
    if (aAjouter.length === 0) {
      return;
    }
    this.messages.update((liste) => [...liste, ...aAjouter]);
    setTimeout(() => {
      const el = this.fil()?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });
  }
}
