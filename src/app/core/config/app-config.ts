import { isDevMode } from '@angular/core';
import { URL_BACKEND } from './backend-url';

/** Réglages du site. Les coordonnées ci-dessous sont des valeurs d'exemple : à remplacer par celles de la mairie. */
export interface AppConfig {
  apiBase: string;
  commune: string;
  contact: { email: string; telephone: string; horaires: string };
  /** À passer à true quand le backend redirige vers le site après la connexion Google (voir README). */
  googleActif: boolean;
}

export const APP_CONFIG: AppConfig = {
  /** Développement : le proxy local (`npm start`). Production : le backend déployé, appelé directement (CORS). */
  apiBase: isDevMode() ? '/api' : `${URL_BACKEND}/api`,
  commune: 'Richard-Toll',
  contact: {
    email: 'contact@mairie-richard-toll.example',
    telephone: '+221 33 000 00 00',
    horaires: 'Du lundi au vendredi, de 8 h à 16 h',
  },
  googleActif: false,
};