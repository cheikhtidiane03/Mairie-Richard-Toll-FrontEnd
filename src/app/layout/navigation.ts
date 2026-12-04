import { Role } from '../core/models/api.models';

export interface EntreeMenu { libelle: string; icone: string; lien: string; /** Actif seulement sur l'adresse exacte (tableaux de bord). */ exact?: boolean; }
export interface GroupeMenu { titre: string; entrees: EntreeMenu[]; }

const COMPTE: GroupeMenu = {
  titre: 'Mon compte',
  entrees: [
    { libelle: 'Notifications', icone: 'notifications', lien: '/notifications' },
    { libelle: 'Paramètres du profil', icone: 'settings', lien: '/profil' },
    { libelle: 'Aide et support', icone: 'help', lien: '/aide' },
  ],
};

const TRAITEMENT: EntreeMenu[] = [
  { libelle: 'Demandes à traiter', icone: 'inbox', lien: '/agent/demandes' },
  { libelle: 'Réclamations', icone: 'report', lien: '/agent/reclamations' },
];

/** Menu de la barre latérale, organisé en groupes, selon le profil connecté. */
export function construireMenu(role: Role): GroupeMenu[] {
  switch (role) {
    case 'CITOYEN':
      return [
        { titre: 'Mes démarches', entrees: [
          { libelle: 'Tableau de bord', icone: 'space_dashboard', lien: '/espace', exact: true },
          { libelle: 'Mes démarches', icone: 'folder_open', lien: '/espace/demandes' },
          { libelle: 'Faire une démarche', icone: 'add_circle', lien: '/demarches' },
          { libelle: 'Mes réclamations', icone: 'report', lien: '/espace/reclamations' },
        ] },
        COMPTE,
      ];
    case 'AGENT':
      return [
        { titre: 'Traitement', entrees: [{ libelle: 'Tableau de bord', icone: 'space_dashboard', lien: '/agent', exact: true }, ...TRAITEMENT] },
        COMPTE,
      ];
    case 'CHEF_SERVICE':
      return [
        { titre: 'Pilotage', entrees: [{ libelle: 'Pilotage du service', icone: 'monitoring', lien: '/chef', exact: true }] },
        { titre: 'Traitement', entrees: [
          { libelle: 'Mon tableau de bord', icone: 'space_dashboard', lien: '/agent', exact: true },
          { libelle: 'Demandes du service', icone: 'inbox', lien: '/agent/demandes' },
          { libelle: 'Réclamations', icone: 'report', lien: '/agent/reclamations' },
        ] },
        COMPTE,
      ];
    case 'AGENT_ACCUEIL':
      return [
        { titre: 'Guichet', entrees: [
          { libelle: 'Accueil du guichet', icone: 'storefront', lien: '/accueil', exact: true },
          { libelle: 'Citoyens', icone: 'person_search', lien: '/accueil/citoyens' },
        ] },
        COMPTE,
      ];
    case 'ADMINISTRATEUR':
      return [
        { titre: 'Pilotage', entrees: [{ libelle: 'Statistiques', icone: 'bar_chart', lien: '/admin', exact: true }] },
        { titre: 'Catalogue', entrees: [
          { libelle: 'Services et formulaires', icone: 'tune', lien: '/admin/services' },
          { libelle: 'Catégories', icone: 'category', lien: '/admin/categories' },
        ] },
        { titre: 'Administration', entrees: [
          { libelle: 'Comptes', icone: 'group', lien: '/admin/comptes' },
          { libelle: 'Assistant virtuel', icone: 'smart_toy', lien: '/admin/assistant' },
          { libelle: "Journal d'audit", icone: 'history', lien: '/admin/audit' },
        ] },
        COMPTE,
      ];
  }
}

const ESPACES: Record<Role, string> = {
  CITOYEN: 'Espace citoyen', AGENT: 'Espace agent', CHEF_SERVICE: 'Chef de service', AGENT_ACCUEIL: 'Guichet', ADMINISTRATEUR: 'Administration',
};
const PROFILS: Record<Role, string> = {
  CITOYEN: 'Citoyen', AGENT: 'Agent de traitement', CHEF_SERVICE: 'Chef de service', AGENT_ACCUEIL: "Agent d'accueil", ADMINISTRATEUR: 'Administrateur',
};
export function libelleEspace(role: Role): string { return ESPACES[role]; }
export function libelleProfil(role: Role): string { return PROFILS[role]; }

/** Minuscules sans accents : « Réclamations » correspond à « reclam ». */
export function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Entrées du menu dont le libellé ou le groupe contient la recherche (6 au plus). */
export function rechercherEntrees(groupes: GroupeMenu[], requete: string): EntreeMenu[] {
  const q = normaliser(requete);
  if (q.length === 0) {
    return [];
  }
  const trouvees: EntreeMenu[] = [];
  for (const g of groupes) {
    for (const e of g.entrees) {
      if (normaliser(e.libelle).includes(q) || normaliser(g.titre).includes(q)) {
        trouvees.push(e);
      }
    }
  }
  return trouvees.slice(0, 6);
}

/** « 12 », « n°12 » ou « #12 » désignent la demande 12. */
export function numeroDemande(requete: string): number | null {
  const m = /^\s*(?:n\s*[°o]?\s*|#)?(\d{1,9})\s*$/i.exec(requete);
  return m ? Number(m[1]) : null;
}

/** Page d'une demande selon le profil (l'administrateur n'en a pas). */
export function lienDemande(role: Role, id: number): string | null {
  switch (role) {
    case 'CITOYEN': return `/espace/demandes/${id}`;
    case 'AGENT':
    case 'CHEF_SERVICE': return `/agent/demandes/${id}`;
    case 'AGENT_ACCUEIL': return `/accueil/demandes/${id}`;
    default: return null;
  }
}
