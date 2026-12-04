export interface RegleMotDePasse { libelle: string; ok: boolean; facultative: boolean; }

export interface EvaluationMotDePasse {
  regles: RegleMotDePasse[];
  /** Nombre de règles respectées (0 à 5). */
  score: number;
  /** Toutes les règles obligatoires sont respectées (et 72 caractères au plus : limite du backend). */
  obligatoiresOk: boolean;
  niveau: 'faible' | 'moyen' | 'fort';
  libelle: string;
}

export function evaluerMotDePasse(valeur: string): EvaluationMotDePasse {
  const regles: RegleMotDePasse[] = [
    { libelle: 'Au moins 8 caractères', ok: valeur.length >= 8, facultative: false },
    { libelle: 'Une lettre majuscule', ok: /\p{Lu}/u.test(valeur), facultative: false },
    { libelle: 'Une lettre minuscule', ok: /\p{Ll}/u.test(valeur), facultative: false },
    { libelle: 'Un chiffre', ok: /\d/.test(valeur), facultative: false },
    { libelle: 'Un caractère spécial (!@#$%...), recommandé', ok: /[^\p{L}\p{N}\s]/u.test(valeur), facultative: true },
  ];
  const score = regles.filter((r) => r.ok).length;
  const obligatoiresOk = regles.every((r) => r.facultative || r.ok) && valeur.length <= 72;
  const niveau = score <= 2 ? 'faible' : score <= 4 ? 'moyen' : 'fort';
  const libelle = niveau === 'faible' ? 'Faible' : niveau === 'moyen' ? 'Moyen' : 'Fort';
  return { regles, score, obligatoiresOk, niveau, libelle };
}
