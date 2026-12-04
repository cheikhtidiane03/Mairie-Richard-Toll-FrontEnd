import { CLASSES_STATUT, LIBELLES_STATUT, LISTE_STATUTS } from './statut-demande';

describe('statuts de demande', () => {
  it('liste les six statuts du cycle de vie dans l’ordre', () => {
    expect(LISTE_STATUTS).toEqual(['BROUILLON', 'PAIEMENT_ATTENTE', 'EN_TRAITEMENT', 'COMPLEMENT_REQUIS', 'VALIDEE', 'REJETEE']);
  });

  it('donne un libellé français et une classe de badge à chaque statut', () => {
    for (const statut of LISTE_STATUTS) {
      expect(LIBELLES_STATUT[statut].length).toBeGreaterThan(0);
      expect(CLASSES_STATUT[statut].startsWith('badge-')).toBe(true);
    }
  });

  it('utilise des libellés distincts', () => {
    const libelles = LISTE_STATUTS.map((s) => LIBELLES_STATUT[s]);
    expect(new Set(libelles).size).toBe(libelles.length);
  });
});
