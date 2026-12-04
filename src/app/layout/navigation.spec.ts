import { construireMenu, libelleEspace, lienDemande, normaliser, numeroDemande, rechercherEntrees } from './navigation';

const ROLES = ['CITOYEN', 'AGENT', 'CHEF_SERVICE', 'AGENT_ACCUEIL', 'ADMINISTRATEUR'] as const;

describe('construireMenu', () => {
  it('donne à chaque profil un menu avec son tableau de bord et un groupe « Mon compte »', () => {
    for (const role of ROLES) {
      const groupes = construireMenu(role);
      expect(groupes.length).toBeGreaterThan(1);
      expect(groupes[groupes.length - 1].titre).toBe('Mon compte');
      expect(groupes[0].entrees[0].exact).toBe(true);
    }
  });

  it('ne mélange pas les espaces : chaque lien reste dans son espace', () => {
    const liens = (r: (typeof ROLES)[number]): string[] => construireMenu(r).flatMap((g) => g.entrees.map((e) => e.lien));
    expect(liens('CITOYEN').some((l) => l.startsWith('/admin') || l.startsWith('/agent'))).toBe(false);
    expect(liens('AGENT').some((l) => l.startsWith('/admin') || l.startsWith('/chef'))).toBe(false);
    expect(liens('ADMINISTRATEUR').some((l) => l.startsWith('/agent') || l.startsWith('/espace'))).toBe(false);
    expect(liens('CHEF_SERVICE')).toContain('/chef');
    expect(liens('AGENT_ACCUEIL')).toContain('/accueil/citoyens');
  });

  it('n’utilise aucun lien en double dans un même menu', () => {
    for (const role of ROLES) {
      const liens = construireMenu(role).flatMap((g) => g.entrees.map((e) => e.lien));
      expect(new Set(liens).size).toBe(liens.length);
    }
  });
});

describe('normaliser', () => {
  it('retire accents et majuscules', () => {
    expect(normaliser('  Réclamations ')).toBe('reclamations');
    expect(normaliser("Journal d'audit")).toBe("journal d'audit");
  });
});

describe('rechercherEntrees', () => {
  const menu = construireMenu('ADMINISTRATEUR');

  it('trouve une page sans tenir compte des accents', () => {
    expect(rechercherEntrees(menu, 'categor').map((e) => e.lien)).toEqual(['/admin/categories']);
    expect(rechercherEntrees(menu, 'AUDIT').map((e) => e.lien)).toEqual(['/admin/audit']);
  });

  it('trouve toutes les pages d’un groupe par son titre', () => {
    expect(rechercherEntrees(menu, 'catalogue').length).toBe(2);
  });

  it('ne renvoie rien pour une recherche vide ou sans résultat', () => {
    expect(rechercherEntrees(menu, '')).toEqual([]);
    expect(rechercherEntrees(menu, '   ')).toEqual([]);
    expect(rechercherEntrees(menu, 'zzzz')).toEqual([]);
  });
});

describe('numeroDemande', () => {
  it('reconnaît « 12 », « n°12 », « N 12 » et « #12 »', () => {
    expect(numeroDemande('12')).toBe(12);
    expect(numeroDemande(' n°12 ')).toBe(12);
    expect(numeroDemande('N 12')).toBe(12);
    expect(numeroDemande('#12')).toBe(12);
  });

  it('refuse les textes qui ne sont pas un numéro', () => {
    expect(numeroDemande('acte 12')).toBeNull();
    expect(numeroDemande('12a')).toBeNull();
    expect(numeroDemande('')).toBeNull();
    expect(numeroDemande('1234567890')).toBeNull();
  });
});

describe('lienDemande', () => {
  it('mène à la page de la demande propre à chaque profil', () => {
    expect(lienDemande('CITOYEN', 7)).toBe('/espace/demandes/7');
    expect(lienDemande('AGENT', 7)).toBe('/agent/demandes/7');
    expect(lienDemande('CHEF_SERVICE', 7)).toBe('/agent/demandes/7');
    expect(lienDemande('AGENT_ACCUEIL', 7)).toBe('/accueil/demandes/7');
  });

  it('n’en propose pas à l’administrateur', () => {
    expect(lienDemande('ADMINISTRATEUR', 7)).toBeNull();
  });
});

describe('libelleEspace', () => {
  it('nomme l’espace de chaque profil', () => {
    expect(libelleEspace('CITOYEN')).toBe('Espace citoyen');
    expect(libelleEspace('ADMINISTRATEUR')).toBe('Administration');
  });
});
