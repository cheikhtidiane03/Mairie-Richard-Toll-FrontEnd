import { Categorie, Role, TypeChamp } from './api.models';

export interface CategorieRequete { nom: string; ordre?: number | null; }

export interface ServiceRequete {
  nom: string;
  description: string | null;
  delaiLegal: number;
  tarif: number;
  categorieId: number | null;
  chefServiceId: number | null;
}

/** La clé d'un champ est générée par le serveur à la création et ne change plus ensuite. */
export interface ChampRequete {
  cle?: string;
  libelle: string;
  type: TypeChamp;
  obligatoire: boolean;
  ordre?: number | null;
  aide: string | null;
  options: string[];
}

export interface UtilisateurAdmin {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  role: Role;
  provider: 'LOCAL' | 'GOOGLE';
  actif: boolean;
  dateCreation: string;
  categories: Categorie[];
}

export interface Audit {
  id: number;
  dateAction: string;
  acteurEmail: string;
  acteurRole: string;
  methode: string;
  chemin: string;
  modele: string | null;
  statut: number;
  adresseIp: string | null;
}

export interface FiltreAudit {
  acteur?: string;
  methode?: string;
  chemin?: string;
  echecs?: boolean | null;
  du?: string;
  au?: string;
}

export interface Article { id: number; titre: string; contenu: string; motsCles: string | null; actif: boolean; dateModification: string; }
export interface ArticleRequete { titre: string; contenu: string; motsCles: string | null; actif: boolean; }
export interface PassageTeste { type: string; titre: string; score: number; }

export interface LigneStat { libelle: string; nombre: number; }
export interface LigneRevenu { moyen: string; nombre: number; montant: number; }
export interface LigneCaisse { agentId: number | null; agent: string; nombre: number; montant: number; }
export interface PointJour { jour: string; nombre: number; }

export interface StatistiquesAdmin {
  periodeJours: number;
  depuis: string;
  demandesParStatut: Record<string, number>;
  demandesSoumises: number;
  enRetard: number;
  delaiMoyenJours: number | null;
  tauxRejetPourcent: number | null;
  revenusTotal: number;
  revenusParMoyen: LigneRevenu[];
  demandesParService: LigneStat[];
  demandesParCategorie: LigneStat[];
  demandesParCanal: Record<string, number>;
  comptesParRole: Record<string, number>;
  especesParAgent: LigneCaisse[];
  soumissionsParJour: PointJour[];
}
