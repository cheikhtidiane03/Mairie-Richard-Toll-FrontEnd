import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { Role } from '../models/api.models';
import { AuthService } from './auth.service';

/** Réservé aux utilisateurs connectés. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  return auth.estConnecte()
    ? true
    : inject(Router).createUrlTree(['/connexion'], { queryParams: { returnUrl: state.url } });
};

/** Pages de connexion / inscription : inutiles pour quelqu'un déjà connecté. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const role = auth.role();
  return role ? inject(Router).createUrlTree([auth.accueilPour(role)]) : true;
};

/** Réservé à certains profils ; les autres sont renvoyés vers leur propre espace. */
export const roleGuard = (...roles: Role[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const role = auth.role();
  if (!role) {
    return router.createUrlTree(['/connexion']);
  }
  return roles.includes(role) ? true : router.createUrlTree([auth.accueilPour(role)]);
};

/**
 * Pour les pages publiques qui existent aussi dans l'espace connecté (démarches, aide, mentions) :
 * la route « avec barre latérale » ne correspond que si l'utilisateur est connecté.
 * Sinon le routeur passe à la même adresse dans le cadre public.
 */
export const estConnecteMatch: CanMatchFn = () => inject(AuthService).estConnecte();
