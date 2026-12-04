export interface ReponseChatbot {
  conversationId: string;
  reponse: string;
  /** Vrai quand l'assistant ne sait pas répondre : on propose alors de parler à la mairie. */
  suggereEscalade: boolean;
  /** Titres des articles de la base de connaissances utilisés pour répondre. */
  sources: string[];
}

export interface LigneConversation { role: 'UTILISATEUR' | 'ASSISTANT'; contenu: string; dateEnvoi: string; }
export interface ConversationChatbot { id: string; messages: LigneConversation[]; }

/** Champs nuls tant que la mairie n'a pas renseigné ses coordonnées côté serveur. */
export interface ContactMairie { telephone: string | null; email: string | null; horaires: string | null; }

export interface EscaladeReponse {
  /** Vrai si le message a été déposé dans la messagerie d'une demande du citoyen. */
  transmis: boolean;
  demandeId: number | null;
  consigne: string;
  contact: ContactMairie;
}
