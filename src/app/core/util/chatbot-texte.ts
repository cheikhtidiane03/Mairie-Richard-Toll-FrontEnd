import { ContactMairie } from '../models/chatbot.models';

export const LONGUEUR_MAX_QUESTION = 500;

/** Question prête à envoyer, ou null si elle est vide ou trop longue. */
export function questionValide(texte: string): string | null {
  const propre = texte.trim();
  return propre.length > 0 && propre.length <= LONGUEUR_MAX_QUESTION ? propre : null;
}

/** Coordonnées à afficher : celles du serveur, complétées par celles du site quand le serveur n'en a pas. */
export function contactAffiche(
  contact: ContactMairie | null,
  parDefaut: { telephone: string; email: string; horaires: string },
): { telephone: string; email: string; horaires: string } {
  return {
    telephone: contact?.telephone || parDefaut.telephone,
    email: contact?.email || parDefaut.email,
    horaires: contact?.horaires || parDefaut.horaires,
  };
}
