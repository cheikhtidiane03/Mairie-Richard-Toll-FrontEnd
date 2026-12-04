import { evaluerMotDePasse } from './password-rules';

describe('evaluerMotDePasse', () => {
  it('refuse un mot de passe trop court', () => {
    expect(evaluerMotDePasse('Ab1').obligatoiresOk).toBe(false);
  });

  it('refuse un mot de passe sans majuscule, sans minuscule ou sans chiffre', () => {
    expect(evaluerMotDePasse('abcdefg1').obligatoiresOk).toBe(false);
    expect(evaluerMotDePasse('ABCDEFG1').obligatoiresOk).toBe(false);
    expect(evaluerMotDePasse('Abcdefgh').obligatoiresOk).toBe(false);
  });

  it('accepte un mot de passe respectant les quatre règles obligatoires', () => {
    const e = evaluerMotDePasse('Abcdefg1');
    expect(e.obligatoiresOk).toBe(true);
    expect(e.score).toBe(4);
    expect(e.niveau).toBe('moyen');
  });

  it('juge fort un mot de passe avec caractère spécial', () => {
    const e = evaluerMotDePasse('Abcdefg1@');
    expect(e.score).toBe(5);
    expect(e.niveau).toBe('fort');
    expect(e.libelle).toBe('Fort');
  });

  it('refuse plus de 72 caractères (limite du serveur)', () => {
    expect(evaluerMotDePasse('Aa1' + 'x'.repeat(70)).obligatoiresOk).toBe(false);
    expect(evaluerMotDePasse('Aa1' + 'x'.repeat(69)).obligatoiresOk).toBe(true);
  });

  it('reconnaît les lettres accentuées', () => {
    expect(evaluerMotDePasse('Éléphant1').obligatoiresOk).toBe(true);
  });
});
