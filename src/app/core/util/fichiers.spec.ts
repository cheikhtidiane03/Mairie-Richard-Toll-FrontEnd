import { TAILLE_MAX_OCTETS, formaterTaille, validerFichier } from './fichiers';

function fichier(nom: string, taille: number): File {
  return new File([new Uint8Array(taille)], nom);
}

describe('validerFichier', () => {
  it('accepte un PDF, un JPEG et un PNG, quelle que soit la casse', () => {
    expect(validerFichier(fichier('acte.pdf', 1000))).toBeNull();
    expect(validerFichier(fichier('photo.JPG', 1000))).toBeNull();
    expect(validerFichier(fichier('scan.Png', 1000))).toBeNull();
  });

  it('refuse un fichier vide', () => {
    expect(validerFichier(fichier('acte.pdf', 0))).toBe('Le fichier est vide.');
  });

  it('refuse un fichier de plus de 5 Mo mais accepte exactement 5 Mo', () => {
    expect(validerFichier(fichier('gros.pdf', TAILLE_MAX_OCTETS + 1))).toContain('trop volumineux');
    expect(validerFichier(fichier('limite.pdf', TAILLE_MAX_OCTETS))).toBeNull();
  });

  it('refuse un format non accepté ou sans extension', () => {
    expect(validerFichier(fichier('note.txt', 10))).toContain('Format non accepté');
    expect(validerFichier(fichier('virus.exe', 10))).toContain('Format non accepté');
    expect(validerFichier(fichier('sansextension', 10))).toContain('Format non accepté');
  });
});

describe('formaterTaille', () => {
  it('affiche octets, kilo-octets et mega-octets', () => {
    expect(formaterTaille(512)).toBe('512 o');
    expect(formaterTaille(2048)).toBe('2 Ko');
    expect(formaterTaille(1.5 * 1024 * 1024)).toBe('1,5 Mo');
  });
});
