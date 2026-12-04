import { Injectable, signal } from '@angular/core';

/** Permet à n'importe quelle page (par exemple l'aide) d'ouvrir la fenêtre de l'assistant. */
@Injectable({ providedIn: 'root' })
export class AssistantControleService {
  /** Compteur de demandes d'ouverture : le widget s'ouvre à chaque changement. */
  readonly demandes = signal(0);

  ouvrir(): void {
    this.demandes.update((n) => n + 1);
  }
}
