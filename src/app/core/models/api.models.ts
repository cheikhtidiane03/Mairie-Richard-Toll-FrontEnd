/** Modèles qui reflètent les réponses de l'API du backend. */

export type Role = 'CITOYEN' | 'AGENT' | 'CHEF_SERVICE' | 'AGENT_ACCUEIL' | 'ADMINISTRATEUR';

export interface AuthResponse {
  token: string;
  refreshToken: string;
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: Role;
}

export interface Utilisateur { id: number; nom: string; prenom: string; email: string; role: Role; }
export interface LoginRequest { email: string; motDePasse: string; }
export interface RegisterRequest { nom: string; prenom: string; email: string; motDePasse: string; telephone?: string; }
export interface MessageResponse { message: string; }

export interface PageResponse<T> {
  contenu: T[];
  page: number;
  taille: number;
  totalElements: number;
  totalPages: number;
  premiere: boolean;
  derniere: boolean;
}

export interface Categorie { id: number; nom: string; ordre: number; }

export interface ServiceMunicipal {
  id: number;
  nom: string;
  description: string | null;
  delaiLegal: number | null;
  tarif: number;
  categorieId: number | null;
  categorie: string | null;
  actif: boolean;
  chefServiceId: number | null;
  chefServiceNom: string | null;
}

export type TypeChamp = 'TEXTE' | 'TEXTE_LONG' | 'NOMBRE' | 'DATE' | 'LISTE' | 'FICHIER';

export interface ChampFormulaire {
  id: number;
  cle: string;
  libelle: string;
  type: TypeChamp;
  obligatoire: boolean;
  ordre: number;
  aide: string | null;
  options: string[];
}

export type StatutDemande =
  | 'BROUILLON' | 'PAIEMENT_ATTENTE' | 'EN_TRAITEMENT' | 'COMPLEMENT_REQUIS' | 'VALIDEE' | 'REJETEE';

export interface DemandeResume {
  id: number;
  serviceNom: string;
  montant: number;
  statut: StatutDemande;
  dateCreation: string;
  dateSoumission: string | null;
}

export interface TableauBordCitoyen {
  brouillons: number;
  aPayer: number;
  enTraitement: number;
  complementsRequis: number;
  validees: number;
  rejetees: number;
  totalPaye: number;
  delaiMoyenJours: number | null;
  messagesNonLus: number;
}

export interface NotificationInterne {
  id: number;
  type: string;
  titre: string;
  message: string;
  demandeId: number | null;
  lien: string | null;
  lue: boolean;
  dateCreation: string;
}
