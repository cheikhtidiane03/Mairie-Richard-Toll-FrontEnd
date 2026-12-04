export interface QuestionFaq { question: string; reponse: string; }

/** Questions fréquentes (texte fixe, à faire relire par la mairie). */
export const FAQ: QuestionFaq[] = [
  { question: 'Comment déposer une demande ?',
    reponse: "Créez un compte ou connectez-vous, choisissez une démarche, remplissez le formulaire et joignez les pièces demandées (PDF, JPEG ou PNG, 5 Mo maximum chacune), puis envoyez votre demande. Si la démarche est payante, le traitement commence après le règlement des frais." },
  { question: 'Comment suivre ma demande ?',
    reponse: "Depuis votre tableau de bord, vous voyez l'état de chaque démarche : en attente de paiement, en cours de traitement, complément demandé, validée ou rejetée. Vous êtes aussi prévenu par une notification et par email aux étapes importantes." },
  { question: 'Comment payer les frais ?',
    reponse: "Les frais d'une démarche payante se règlent en ligne (Wave ou Orange Money, lorsque le paiement en ligne est disponible) ou en espèces au guichet de la mairie, où un reçu vous est remis." },
  { question: "Que faire si l'on me demande un complément ?",
    reponse: "Ouvrez la demande, fournissez uniquement les éléments indiqués (nouvelles pièces ou champs à corriger), puis renvoyez-la. Sans réponse de votre part, la demande reste en attente." },
  { question: 'Comment récupérer mon document ?',
    reponse: "Lorsque la demande est validée, le document final (PDF) est disponible en téléchargement depuis le détail de la demande. Si vous avez déposé votre demande au guichet, il vous y est remis." },
  { question: "J'ai oublié mon mot de passe",
    reponse: "Sur la page de connexion, choisissez « Mot de passe oublié » : un lien de réinitialisation, valable une heure, est envoyé à votre adresse email." },
];
