export interface CitoyenGuichet {
  id: number;
  nom: string;
  prenom: string;
  telephone: string | null;
  email: string | null;
  /** Vrai si le citoyen n'a pas d'adresse email (un identifiant fictif est utilisé en interne). */
  sansEmail: boolean;
  creeAuGuichet: boolean;
  dateCreation: string;
}

export interface CitoyenGuichetRequete {
  nom: string;
  prenom: string;
  telephone?: string;
  email?: string;
  /** À renvoyer à vrai pour créer un homonyme du même numéro de téléphone. */
  confirmerDoublon?: boolean;
}

export interface TableauBordAccueil {
  demandesCreeesAujourdhui: number;
  citoyensEnregistresAujourdhui: number;
  encaissementsAujourdhui: number;
  montantEncaisseAujourdhui: number;
  enAttentePaiementAuGuichet: number;
}
