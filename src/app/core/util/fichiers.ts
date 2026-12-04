import { HttpResponse } from '@angular/common/http';

export const TAILLE_MAX_OCTETS = 5 * 1024 * 1024;
const EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'];

/** Contrôle rapide avant l'envoi ; le serveur revérifie le contenu réel du fichier. */
export function validerFichier(fichier: File): string | null {
  if (fichier.size === 0) {
    return 'Le fichier est vide.';
  }
  if (fichier.size > TAILLE_MAX_OCTETS) {
    return 'Fichier trop volumineux : 5 Mo au maximum.';
  }
  const extension = fichier.name.split('.').pop()?.toLowerCase() ?? '';
  if (!EXTENSIONS.includes(extension)) {
    return 'Format non accepté : PDF, JPEG ou PNG uniquement.';
  }
  return null;
}

export function formaterTaille(octets: number): string {
  if (octets < 1024) { return `${octets} o`; }
  if (octets < 1024 * 1024) { return `${Math.round(octets / 1024)} Ko`; }
  return `${(octets / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

/** Les téléchargements exigent le jeton : on récupère le fichier par HTTP puis on le « clique » depuis le navigateur. */
export function enregistrerFichier(reponse: HttpResponse<Blob>, nomParDefaut: string): void {
  const blob = reponse.body;
  if (!blob) {
    return;
  }
  const nom = nomDepuisEntete(reponse.headers.get('Content-Disposition')) ?? nomParDefaut;
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nom;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function nomDepuisEntete(entete: string | null): string | null {
  if (!entete) {
    return null;
  }
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(entete);
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1]);
    } catch {
      /* encodage invalide : on essaie la forme simple */
    }
  }
  const simple = /filename="?([^";]+)"?/i.exec(entete);
  return simple ? simple[1] : null;
}
