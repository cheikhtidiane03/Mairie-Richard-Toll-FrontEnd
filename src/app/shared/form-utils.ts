import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { evaluerMotDePasse } from './password-rules';

/** Message d'erreur d'un champ, affiché seulement une fois le champ touché. */
export function messageErreur(c: AbstractControl | null, libelle = 'Ce champ'): string | null {
  if (!c || !(c.touched || c.dirty) || !c.errors) {
    return null;
  }
  if (c.errors['required']) { return `${libelle} est obligatoire.`; }
  if (c.errors['email']) { return 'Adresse email invalide.'; }
  if (c.errors['maxlength']) { return `${libelle} est trop long.`; }
  if (c.errors['faible']) { return 'Le mot de passe ne respecte pas les règles ci-dessous.'; }
  return `${libelle} est invalide.`;
}

export const motDePasseValide: ValidatorFn = (c): ValidationErrors | null =>
  evaluerMotDePasse(String(c.value ?? '')).obligatoiresOk ? null : { faible: true };

/** Vérifie que deux champs d'un groupe ont la même valeur. */
export function correspondance(champ: string, confirmation: string): ValidatorFn {
  return (groupe) => (groupe.get(champ)?.value === groupe.get(confirmation)?.value ? null : { correspondance: true });
}
