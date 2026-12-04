/** Les liens des notifications sont des adresses complètes du site : on ne garde que le chemin (et la requête). */
export function cheminDeLien(lien: string | null): string | null {
  if (!lien) {
    return null;
  }
  try {
    const url = new URL(lien, globalThis.location.origin);
    return url.pathname + url.search;
  } catch {
    return null;
  }
}
