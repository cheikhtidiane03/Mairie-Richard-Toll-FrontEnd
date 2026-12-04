import { ACCENT_PAR_DEFAUT, autreMode, modeValide } from './theme';

describe('modeValide', () => {
  it('garde le choix mémorisé quand il est valide, quelle que soit la préférence du système', () => {
    expect(modeValide('clair', true)).toBe('clair');
    expect(modeValide('sombre', false)).toBe('sombre');
  });

  it('suit la préférence du système à la première visite', () => {
    expect(modeValide(null, true)).toBe('sombre');
    expect(modeValide(null, false)).toBe('clair');
    expect(modeValide(undefined, true)).toBe('sombre');
  });

  it('ignore une ancienne valeur devenue inconnue (« systeme », accent…)', () => {
    expect(modeValide('systeme', false)).toBe('clair');
    expect(modeValide('rose', true)).toBe('sombre');
  });
});

describe('autreMode', () => {
  it('bascule entre clair et sombre', () => {
    expect(autreMode('clair')).toBe('sombre');
    expect(autreMode('sombre')).toBe('clair');
  });
});

describe('accent', () => {
  it('est une couleur hexadécimale', () => {
    expect(/^#[0-9a-f]{6}$/i.test(ACCENT_PAR_DEFAUT)).toBe(true);
  });
});
