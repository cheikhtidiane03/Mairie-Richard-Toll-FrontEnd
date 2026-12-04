import { StatutDemande } from '../core/models/api.models';
import type { CleCouleur } from './graphique-util';

export const LIBELLES_STATUT: Record<StatutDemande, string> = {
  BROUILLON: 'Brouillon',
  PAIEMENT_ATTENTE: 'En attente de paiement',
  EN_TRAITEMENT: 'En cours de traitement',
  COMPLEMENT_REQUIS: 'Complément demandé',
  VALIDEE: 'Validée',
  REJETEE: 'Rejetée',
};

export const CLASSES_STATUT: Record<StatutDemande, string> = {
  BROUILLON: 'badge-gris',
  PAIEMENT_ATTENTE: 'badge-jaune',
  EN_TRAITEMENT: 'badge-bleu',
  COMPLEMENT_REQUIS: 'badge-orange',
  VALIDEE: 'badge-vert',
  REJETEE: 'badge-rouge',
};

export const LISTE_STATUTS: StatutDemande[] = [
  'BROUILLON', 'PAIEMENT_ATTENTE', 'EN_TRAITEMENT', 'COMPLEMENT_REQUIS', 'VALIDEE', 'REJETEE',
];

/** Couleur de chaque statut dans les graphiques (anneaux, barres). */
export const COULEURS_GRAPHIQUE: Record<StatutDemande, CleCouleur> = {
  BROUILLON: 'gris',
  PAIEMENT_ATTENTE: 'jaune',
  EN_TRAITEMENT: 'bleu',
  COMPLEMENT_REQUIS: 'orange',
  VALIDEE: 'accent',
  REJETEE: 'rouge',
};
