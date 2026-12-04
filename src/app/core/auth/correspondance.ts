/**
 * Garde « canMatch » du cadre à barre latérale.
 *
 * Pourquoi : une route à chemin vide qui contient des enfants correspond aussi à l'adresse vide « / » même quand
 * aucun enfant n'y correspond (comportement du routeur Angular). Sans cette garde, l'accueil du site « / » était
 * capté par le cadre des espaces connectés et renvoyait vers la page de connexion. Ici, le cadre ne correspond
 * qu'à une adresse qui contient au moins un segment (« /espace », « /admin », « /demarches »…).
 */
export function adresseNonVide(_route: unknown, segments: readonly unknown[]): boolean {
  return segments.length > 0;
}
