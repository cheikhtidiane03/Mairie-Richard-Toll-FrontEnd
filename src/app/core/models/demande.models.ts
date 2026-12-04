import { Role, StatutDemande, TypeChamp } from './api.models';

export interface PieceInfo { nomOriginal: string; typeMime: string; tailleOctets: number; dateUpload: string; }
export interface DocumentFinal { nomFichier: string; typeMime: string; tailleOctets: number; dateGeneration: string; }
export interface ComplementInfo { message: string; dateDemande: string; dateReponse: string | null; }

/** Champ du formulaire figé dans une demande, avec la réponse du citoyen. */
export interface ChampDemande {
  cle: string;
  libelle: string;
  type: TypeChamp;
  obligatoire: boolean;
  ordre: number;
  aide: string | null;
  options: string[];
  valeur: string | null;
  renseigne: boolean;
  piece: PieceInfo | null;
  /** Vrai si la mairie a demandé cet élément lors du dernier complément. */
  complementDemande: boolean;
  complementFourni: boolean;
}

export interface DemandeDetail {
  id: number;
  serviceId: number;
  serviceNom: string;
  delaiLegal: number | null;
  montant: number;
  statut: StatutDemande;
  dateCreation: string;
  dateSoumission: string | null;
  dateTraitement: string | null;
  motifRejet: string | null;
  documentFinal: DocumentFinal | null;
  complement: ComplementInfo | null;
  champs: ChampDemande[];
}

export type MoyenPaiement = 'WAVE' | 'ORANGE_MONEY' | 'ESPECES';
export type StatutPaiement = 'EN_ATTENTE' | 'REUSSI' | 'ECHEC' | 'ANNULE';

export interface Paiement {
  demandeId: number;
  demandeStatut: StatutDemande;
  reference: string;
  moyen: MoyenPaiement;
  statut: StatutPaiement;
  montant: number;
  /** Renseigné seulement tant que le paiement est en attente. */
  lienPaiement: string | null;
  /** Renseigné une fois le paiement réussi. */
  numeroRecu: string | null;
  dateCreation: string;
  datePaiement: string | null;
}

export interface MessageChat {
  id: number;
  contenu: string;
  dateEnvoi: string;
  auteurId: number;
  auteurNom: string;
  cote: 'CITOYEN' | 'PERSONNEL';
  mien: boolean;
  lu: boolean;
  dateLecture: string | null;
}

export type StatutReclamation = 'OUVERTE' | 'EN_COURS' | 'RESOLUE' | 'REJETEE';

export interface Reclamation {
  id: number;
  demandeId: number;
  serviceNom: string;
  objet: string;
  description: string;
  statut: StatutReclamation;
  reponse: string | null;
  dateCreation: string;
  dateReponse: string | null;
}

export interface Profil {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  role: Role;
}
