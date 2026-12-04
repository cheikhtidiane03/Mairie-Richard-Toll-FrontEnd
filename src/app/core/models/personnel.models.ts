import { Role, StatutDemande } from './api.models';
import { ChampDemande, ComplementInfo, DocumentFinal, MoyenPaiement, StatutPaiement, StatutReclamation } from './demande.models';

export interface PersonneResume { id: number; nom: string; prenom: string; email: string; telephone: string | null; }

export interface PaiementResume {
  statut: StatutPaiement;
  moyen: MoyenPaiement;
  montant: number;
  numeroRecu: string | null;
  datePaiement: string | null;
}

/** Ligne de la file des demandes du personnel. */
export interface DemandeAgentResume {
  id: number;
  serviceNom: string;
  categorie: string | null;
  citoyenNom: string;
  montant: number;
  statut: StatutDemande;
  dateSoumission: string | null;
  agentId: number | null;
  agentNom: string | null;
}

export interface DemandeAgentDetail {
  id: number;
  serviceId: number;
  serviceNom: string;
  categorie: string | null;
  delaiLegal: number | null;
  montant: number;
  statut: StatutDemande;
  dateCreation: string;
  dateSoumission: string | null;
  dateTraitement: string | null;
  citoyen: PersonneResume;
  agent: PersonneResume | null;
  paiement: PaiementResume | null;
  /** Vrai quand une demande rejetée a déjà été payée : la mairie doit rembourser. */
  remboursementRequis: boolean;
  motifRejet: string | null;
  documentFinal: DocumentFinal | null;
  complement: ComplementInfo | null;
  champs: ChampDemande[];
}

export type FiltreAffectation = 'MOI' | 'NON_AFFECTEES';

export interface AgentCharge { id: number; nom: string; prenom: string; email: string; role: Role; demandesEnCours: number; }

export interface ComplementRequete { message: string; champsARouvrir: string[]; nouvellesPieces: string[]; }

export interface TableauBordAgent {
  enTraitement: number;
  complementsRequis: number;
  enRetard: number;
  valideesCeMois: number;
  rejeteesCeMois: number;
  delaiMoyenJours: number | null;
  nonAffecteesDuPerimetre: number;
  messagesNonLus: number;
}

export interface TableauBordChef {
  periodeJours: number;
  nonAffectees: number;
  enTraitement: number;
  complementsRequis: number;
  enRetard: number;
  valideesPeriode: number;
  rejeteesPeriode: number;
  delaiMoyenJours: number | null;
  tauxRejetPourcent: number | null;
  chargeParAgent: AgentCharge[];
}

export interface ReclamationAgent {
  id: number;
  demandeId: number;
  serviceNom: string;
  demandeStatut: StatutDemande;
  citoyen: PersonneResume;
  agentDeLaDemande: string | null;
  objet: string;
  description: string;
  statut: StatutReclamation;
  traitePar: string | null;
  reponse: string | null;
  dateCreation: string;
  dateReponse: string | null;
}

export interface NonLusDemande { demandeId: number; serviceNom: string; nonLus: number; }
export interface NonLusPersonnel { total: number; demandes: NonLusDemande[]; }
