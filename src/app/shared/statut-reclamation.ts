import { StatutReclamation } from '../core/models/demande.models';

export const LIBELLES_RECLAMATION: Record<StatutReclamation, string> = {
  OUVERTE: 'Ouverte',
  EN_COURS: 'En cours d’examen',
  RESOLUE: 'Traitée',
  REJETEE: 'Non retenue',
};

export const CLASSES_RECLAMATION: Record<StatutReclamation, string> = {
  OUVERTE: 'badge-jaune',
  EN_COURS: 'badge-bleu',
  RESOLUE: 'badge-vert',
  REJETEE: 'badge-gris',
};
