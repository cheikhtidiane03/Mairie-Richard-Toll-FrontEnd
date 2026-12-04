const CLE = 'mairie.session';

export interface JetonsStockes { token: string; refreshToken: string; }

/**
 * Les jetons sont conservés dans le navigateur (localStorage) pour survivre au rechargement de la page.
 * Compromis connu : un script malveillant (XSS) pourrait les lire. Angular échappe les contenus par défaut ;
 * ajoutez une politique CSP au reverse proxy en production.
 */
export const tokenStorage = {
  lire(): JetonsStockes | null {
    try {
      const brut = localStorage.getItem(CLE);
      if (!brut) {
        return null;
      }
      const j = JSON.parse(brut) as Partial<JetonsStockes>;
      return typeof j.token === 'string' && typeof j.refreshToken === 'string'
        ? { token: j.token, refreshToken: j.refreshToken }
        : null;
    } catch {
      return null;
    }
  },
  ecrire(jetons: JetonsStockes): void {
    try {
      localStorage.setItem(CLE, JSON.stringify(jetons));
    } catch {
      /* stockage indisponible (navigation privée, quota) : la session ne survivra pas au rechargement */
    }
  },
  effacer(): void {
    try {
      localStorage.removeItem(CLE);
    } catch {
      /* rien à faire */
    }
  },
};
