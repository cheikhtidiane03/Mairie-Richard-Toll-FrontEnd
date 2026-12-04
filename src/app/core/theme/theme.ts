
export type ModeTheme = 'clair' | 'sombre';

export const CLE_MODE = 'mairie.theme.mode';
export const CLE_ACCENT = 'mairie.theme.accent';

export const ACCENT_PAR_DEFAUT = '#0a9a3c';

export const MODES = [
  { id: 'clair' as const, libelle: 'Clair', icone: 'light_mode' },
  { id: 'sombre' as const, libelle: 'Sombre', icone: 'dark_mode' },
];

export const ACCENTS = [
  { id: 'vert', libelle: 'Vert', couleur: '#0a9a3c' },
  { id: 'bleu', libelle: 'Bleu', couleur: '#2563eb' },
  { id: 'violet', libelle: 'Violet', couleur: '#7c3aed' },
  { id: 'orange', libelle: 'Orange', couleur: '#ea580c' },
  { id: 'rouge', libelle: 'Rouge', couleur: '#dc2626' },
  { id: 'rose', libelle: 'Rose', couleur: '#db2777' },
];

export function modeValide(
  valeur: unknown,
  systemeSombre: boolean,
): ModeTheme {
  if (valeur === 'clair' || valeur === 'sombre') {
    return valeur;
  }

  return systemeSombre ? 'sombre' : 'clair';
}

export function autreMode(mode: ModeTheme): ModeTheme {
  return mode === 'sombre' ? 'clair' : 'sombre';
}
