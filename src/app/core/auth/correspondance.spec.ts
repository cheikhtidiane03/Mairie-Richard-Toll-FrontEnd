import { adresseNonVide } from './correspondance';

describe('adresseNonVide', () => {
  it('refuse l’adresse vide (l’accueil du site « / »)', () => {
    expect(adresseNonVide({}, [])).toBe(false);
  });

  it('accepte toute adresse qui contient au moins un segment', () => {
    expect(adresseNonVide({}, [{ path: 'espace' }])).toBe(true);
    expect(adresseNonVide({}, [{ path: 'admin' }, { path: 'audit' }])).toBe(true);
  });
});
