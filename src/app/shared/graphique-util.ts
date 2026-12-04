export type CleCouleur = 'accent' | 'bleu' | 'orange' | 'jaune' | 'rouge' | 'violet' | 'turquoise' | 'gris';
export type TypeGraphique = 'ligne' | 'barres' | 'barres-horizontales' | 'anneau';

export interface SerieGraphique {
  nom: string;
  valeurs: number[];
  /** Une couleur pour toute la série. */
  couleur?: CleCouleur;
  /** Une couleur par valeur (anneaux et barres colorées par catégorie). */
  couleurs?: CleCouleur[];
}

export type PaletteGraphique = Record<CleCouleur | 'texte' | 'grille' | 'fond', string>;

/** Ordre des couleurs quand aucune n'est imposée. */
export const ORDRE_COULEURS: CleCouleur[] = ['accent', 'bleu', 'orange', 'jaune', 'rouge', 'violet', 'turquoise', 'gris'];

/** Mélange deux couleurs hexadécimales : `part` = proportion de `a` (0 à 1). */
export function melanger(a: string, b: string, part: number): string {
  const ca = hexVersRvb(a), cb = hexVersRvb(b);
  if (!ca || !cb) {
    return a;
  }
  const m = (x: number, y: number): string => Math.round(x * part + y * (1 - part)).toString(16).padStart(2, '0');
  return `#${m(ca[0], cb[0])}${m(ca[1], cb[1])}${m(ca[2], cb[2])}`;
}

function hexVersRvb(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) {
    return null;
  }
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function hexVersRgba(hex: string, alpha: number): string {
  const c = hexVersRvb(hex);
  return c ? `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})` : hex;
}

/** Couleurs des graphiques : les mêmes teintes que `styles.scss`, adaptées au thème affiché. */
export function paletteGraphique(sombre: boolean, accent: string): PaletteGraphique {
  return sombre
    ? { accent: melanger(accent, '#ffffff', .78), bleu: '#7b97ff', orange: '#f59e3b', jaune: '#f3d36a', rouge: '#f0645a', violet: '#a78bfa', turquoise: '#2dd4bf', gris: '#6b7682',
        texte: '#9aa5b1', grille: '#2a343f', fond: '#151b22' }
    : { accent, bleu: '#2d5bea', orange: '#e8820c', jaune: '#f9c933', rouge: '#d92d20', violet: '#7c3aed', turquoise: '#0f766e', gris: '#9aa1a8',
        texte: '#5b6168', grille: '#e6e8eb', fond: '#ffffff' };
}

export function formaterNombre(valeur: number): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(valeur);
}

/** Texte lu par les lecteurs d'écran à la place de l'image du graphique. */
export function resumeAccessible(titre: string, libelles: string[], series: SerieGraphique[], unite: string): string {
  const suffixe = unite ? ' ' + unite : '';
  const corps = series
    .map((s) => {
      const points = libelles.slice(0, 12).map((l, i) => `${l} : ${formaterNombre(s.valeurs[i] ?? 0)}${suffixe}`).join(', ');
      const plus = libelles.length > 12 ? ` et ${libelles.length - 12} autres valeurs` : '';
      return (series.length > 1 ? `${s.nom} : ` : '') + points + plus;
    })
    .join('. ');
  return corps ? `${titre}. ${corps}` : `${titre} : aucune donnée`;
}

/** « 2026-11-03 » devient « 03/11 ». */
export function jourCourt(iso: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[2]}/${m[1]}` : iso;
}
