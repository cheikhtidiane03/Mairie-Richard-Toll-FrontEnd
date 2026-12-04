import { HttpErrorResponse } from '@angular/common/http';

export interface ErreurApi { statut: number; message: string; details: string[]; }

/** Transforme une erreur HTTP en message lisible (corps { message, details } du backend). */
export function lireErreur(err: unknown): ErreurApi {
  if (err instanceof HttpErrorResponse) {
    const corps = err.error as { message?: unknown; details?: unknown } | null;
    const message =
      corps && typeof corps === 'object' && typeof corps.message === 'string' && corps.message.length > 0
        ? corps.message
        : messageParDefaut(err.status);
    const details =
      corps && typeof corps === 'object' && Array.isArray(corps.details)
        ? corps.details.filter((d): d is string => typeof d === 'string')
        : [];
    return { statut: err.status, message, details };
  }
  return { statut: 0, message: 'Une erreur inattendue est survenue. Réessayez.', details: [] };
}

function messageParDefaut(statut: number): string {
  switch (statut) {
    case 0: return 'Impossible de joindre le serveur. Vérifiez votre connexion.';
    case 401: return 'Votre session a expiré. Reconnectez-vous.';
    case 403: return "Vous n'avez pas accès à cette page.";
    case 404: return 'Élément introuvable.';
    case 429: return 'Trop de tentatives. Patientez un moment.';
    case 503: return 'Service momentanément indisponible. Réessayez dans un instant.';
    default: return 'Une erreur est survenue. Réessayez.';
  }
}
