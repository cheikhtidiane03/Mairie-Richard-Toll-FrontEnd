import { ORDRE_COULEURS, formaterNombre, hexVersRgba, jourCourt, melanger, paletteGraphique, resumeAccessible } from './graphique-util';

describe('hexVersRgba', () => {
  it('convertit #rrggbb et #rgb', () => {
    expect(hexVersRgba('#0a9a3c', 0.5)).toBe('rgba(10, 154, 60, 0.5)');
    expect(hexVersRgba('#fff', 1)).toBe('rgba(255, 255, 255, 1)');
  });

  it('laisse une couleur non hexadécimale inchangée', () => {
    expect(hexVersRgba('red', 0.5)).toBe('red');
  });
});

describe('melanger', () => {
  it('mélange deux couleurs selon la proportion', () => {
    expect(melanger('#000000', '#ffffff', 1)).toBe('#000000');
    expect(melanger('#000000', '#ffffff', 0)).toBe('#ffffff');
    expect(melanger('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  it('renvoie la première couleur si l’une des deux est invalide', () => {
    expect(melanger('rouge', '#ffffff', 0.5)).toBe('rouge');
  });
});

describe('paletteGraphique', () => {
  it('définit toutes les couleurs, dans les deux thèmes', () => {
    for (const sombre of [false, true]) {
      const p = paletteGraphique(sombre, '#2563eb');
      for (const cle of [...ORDRE_COULEURS, 'texte', 'grille', 'fond'] as const) {
        expect(/^#[0-9a-f]{6}$/i.test(p[cle])).toBe(true);
      }
    }
  });

  it('reprend l’accent tel quel en clair et l’éclaircit en sombre', () => {
    expect(paletteGraphique(false, '#2563eb').accent).toBe('#2563eb');
    expect(paletteGraphique(true, '#2563eb').accent).not.toBe('#2563eb');
  });

  it('change le fond et le texte entre les deux thèmes', () => {
    expect(paletteGraphique(false, '#0a9a3c').fond).not.toBe(paletteGraphique(true, '#0a9a3c').fond);
    expect(paletteGraphique(false, '#0a9a3c').texte).not.toBe(paletteGraphique(true, '#0a9a3c').texte);
  });
});

describe('formaterNombre', () => {
  it('utilise le format français', () => {
    expect(formaterNombre(5)).toBe('5');
    expect(formaterNombre(2.5)).toBe('2,5');
    expect(formaterNombre(1000).replace(/\s/g, ' ')).toBe('1 000');
  });
});

describe('jourCourt', () => {
  it('transforme une date ISO en jour/mois', () => {
    expect(jourCourt('2026-11-03')).toBe('03/11');
    expect(jourCourt('2026-12-25T10:00:00')).toBe('25/12');
  });

  it('laisse un texte inconnu inchangé', () => {
    expect(jourCourt('hier')).toBe('hier');
  });
});

describe('resumeAccessible', () => {
  it('décrit les valeurs du graphique', () => {
    const r = resumeAccessible('Demandes par statut', ['Validée', 'Rejetée'], [{ nom: 'Demandes', valeurs: [5, 2] }], '');
    expect(r).toBe('Demandes par statut. Validée : 5, Rejetée : 2');
  });

  it('indique l’absence de données', () => {
    expect(resumeAccessible('Revenus', [], [], 'FCFA')).toBe('Revenus : aucune donnée');
  });

  it('ajoute l’unité et signale les valeurs en trop', () => {
    const libelles = Array.from({ length: 14 }, (_, i) => `L${i}`);
    const r = resumeAccessible('Test', libelles, [{ nom: 'S', valeurs: libelles.map(() => 1) }], 'FCFA');
    expect(r).toContain('L0 : 1 FCFA');
    expect(r).toContain('et 2 autres valeurs');
  });
});
