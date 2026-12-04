import { LONGUEUR_MAX_QUESTION, contactAffiche, questionValide } from './chatbot-texte';

describe('questionValide', () => {
  it('retire les espaces autour de la question', () => {
    expect(questionValide('  Comment payer ?  ')).toBe('Comment payer ?');
  });

  it('refuse une question vide ou faite d’espaces', () => {
    expect(questionValide('')).toBeNull();
    expect(questionValide('    ')).toBeNull();
  });

  it('accepte 500 caractères et refuse 501 (limite du serveur)', () => {
    expect(questionValide('a'.repeat(LONGUEUR_MAX_QUESTION))).not.toBeNull();
    expect(questionValide('a'.repeat(LONGUEUR_MAX_QUESTION + 1))).toBeNull();
  });
});

describe('contactAffiche', () => {
  const defaut = { telephone: '+221 33 000 00 00', email: 'contact@mairie.sn', horaires: 'Lundi au vendredi, 8h-16h' };

  it('utilise les coordonnées du serveur quand elles existent', () => {
    const c = contactAffiche({ telephone: '+221 77 111 11 11', email: 'etat-civil@mairie.sn', horaires: '9h-12h' }, defaut);
    expect(c).toEqual({ telephone: '+221 77 111 11 11', email: 'etat-civil@mairie.sn', horaires: '9h-12h' });
  });

  it('complète champ par champ avec celles du site', () => {
    const c = contactAffiche({ telephone: null, email: 'etat-civil@mairie.sn', horaires: null }, defaut);
    expect(c.telephone).toBe('+221 33 000 00 00');
    expect(c.email).toBe('etat-civil@mairie.sn');
    expect(c.horaires).toBe('Lundi au vendredi, 8h-16h');
  });

  it('retombe sur les valeurs du site sans réponse du serveur', () => {
    expect(contactAffiche(null, defaut)).toEqual(defaut);
  });
});
