import { Injectable, signal } from '@angular/core';
import { CitoyenGuichet } from '../models/guichet.models';

const CLE = 'mairie.guichet.citoyen';

/**
 * Citoyen en cours de traitement au guichet. L'API ne permet pas de relire un citoyen par son numéro :
 * on le garde donc en mémoire (et dans l'onglet, pour survivre à un rechargement de la page).
 */
@Injectable({ providedIn: 'root' })
export class CitoyenCourantService {
  private readonly _courant = signal<CitoyenGuichet | null>(this.lire());
  readonly courant = this._courant.asReadonly();

  definir(citoyen: CitoyenGuichet): void {
    this._courant.set(citoyen);
    try {
      sessionStorage.setItem(CLE, JSON.stringify(citoyen));
    } catch {
      /* stockage indisponible : on garde seulement la mémoire */
    }
  }

  private lire(): CitoyenGuichet | null {
    try {
      const brut = sessionStorage.getItem(CLE);
      return brut ? (JSON.parse(brut) as CitoyenGuichet) : null;
    } catch {
      return null;
    }
  }
}
