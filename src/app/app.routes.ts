import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard, estConnecteMatch } from './core/auth/auth.guards';
import { adresseNonVide } from './core/auth/correspondance';

const enConstruction = () =>
  import('./features/en-construction.component').then((m) => m.EnConstructionComponent);

/**
 * Deux cadres : « application » (barre latérale, espaces connectés) puis « site » (en-tête et pied de page, pages publiques).
 * ATTENTION à l'ordre : le routeur prend la première route qui correspond. Le groupe « cadre du site » contient une
 * route « ** » (page introuvable) qui accepte n'importe quelle adresse : il doit donc venir EN DERNIER,
 * après les pages d'authentification, sinon celles-ci ne sont jamais atteintes.
 */
export const routes: Routes = [
  // Pages d'authentification (sans en-tête ni pied de page)
  { path: 'connexion', title: 'Connexion', canActivate: [guestGuard], loadComponent: () => import('./features/auth/connexion.component').then((m) => m.ConnexionComponent) },
  { path: 'inscription', title: 'Créer un compte', canActivate: [guestGuard], loadComponent: () => import('./features/auth/inscription.component').then((m) => m.InscriptionComponent) },
  { path: 'mot-de-passe-oublie', title: 'Mot de passe oublié', canActivate: [guestGuard], loadComponent: () => import('./features/auth/mot-de-passe-oublie.component').then((m) => m.MotDePasseOublieComponent) },
  { path: 'reinitialiser-mot-de-passe', title: 'Nouveau mot de passe', loadComponent: () => import('./features/auth/reinitialiser.component').then((m) => m.ReinitialiserComponent) },

  // Les liens des emails pointent vers /mes-demandes/:id
  { path: 'mes-demandes/:id', redirectTo: '/espace/demandes/:id' },

  // Espaces connectés : cadre à barre latérale (citoyen, agent, chef de service, guichet, administration)
  {
    path: '',
    // sans cette garde, « / » (accueil du site) serait capté par ce cadre : voir core/auth/correspondance.ts
    canMatch: [adresseNonVide],
    canActivate: [authGuard],
    loadComponent: () => import('./layout/app-shell.component').then((m) => m.AppShellComponent),
    children: [
      // Espace citoyen
      {
        path: 'espace',
        canActivate: [authGuard, roleGuard('CITOYEN')],
        children: [
          { path: '', title: 'Mon tableau de bord', loadComponent: () => import('./features/citoyen/tableau-de-bord.component').then((m) => m.TableauDeBordComponent) },
          { path: 'nouvelle-demande/:serviceId', title: 'Nouvelle démarche', loadComponent: () => import('./features/demande/nouvelle-demande.component').then((m) => m.NouvelleDemandeComponent) },
          { path: 'demandes', title: 'Mes démarches', loadComponent: () => import('./features/citoyen/mes-demandes.component').then((m) => m.MesDemandesComponent) },
          { path: 'demandes/:id', title: 'Ma demande', loadComponent: () => import('./features/demande/demande-detail.component').then((m) => m.DemandeDetailComponent) },
          { path: 'reclamations', title: 'Mes réclamations', loadComponent: () => import('./features/citoyen/reclamations-page.component').then((m) => m.ReclamationsPageComponent) },
        ],
      },

      // Pages communes à tous les profils connectés
      { path: 'profil', canActivate: [authGuard], title: 'Paramètres du profil', loadComponent: () => import('./features/citoyen/profil.component').then((m) => m.ProfilComponent) },
      { path: 'notifications', canActivate: [authGuard], title: 'Notifications', loadComponent: () => import('./features/citoyen/notifications-page.component').then((m) => m.NotificationsPageComponent) },

      // Espace du personnel (agent et chef de service)
      {
        path: 'agent',
        canActivate: [authGuard, roleGuard('AGENT', 'CHEF_SERVICE')],
        children: [
          { path: '', title: 'Tableau de bord', loadComponent: () => import('./features/personnel/agent-tableau-de-bord.component').then((m) => m.AgentTableauDeBordComponent) },
          { path: 'demandes', title: 'Demandes à traiter', loadComponent: () => import('./features/personnel/file-demandes.component').then((m) => m.FileDemandesComponent) },
          { path: 'demandes/:id', title: 'Dossier de la demande', loadComponent: () => import('./features/personnel/demande-agent-detail.component').then((m) => m.DemandeAgentDetailComponent) },
          { path: 'reclamations', title: 'Réclamations', loadComponent: () => import('./features/personnel/reclamations-agent.component').then((m) => m.ReclamationsAgentComponent) },
          { path: 'reclamations/:id', title: 'Réclamation', loadComponent: () => import('./features/personnel/reclamation-agent-detail.component').then((m) => m.ReclamationAgentDetailComponent) },
        ],
      },
      { path: 'chef', canActivate: [authGuard, roleGuard('CHEF_SERVICE')], title: 'Pilotage du service', loadComponent: () => import('./features/personnel/chef-tableau-de-bord.component').then((m) => m.ChefTableauDeBordComponent) },
      // Guichet (agent d'accueil)
      {
        path: 'accueil',
        canActivate: [authGuard, roleGuard('AGENT_ACCUEIL')],
        children: [
          { path: '', title: 'Guichet', loadComponent: () => import('./features/guichet/accueil-tableau-de-bord.component').then((m) => m.AccueilTableauDeBordComponent) },
          { path: 'citoyens', title: 'Citoyens', loadComponent: () => import('./features/guichet/citoyens.component').then((m) => m.CitoyensComponent) },
          { path: 'citoyens/:id', title: 'Dossier du citoyen', loadComponent: () => import('./features/guichet/citoyen-dossier.component').then((m) => m.CitoyenDossierComponent) },
          { path: 'demandes/:id', title: 'Demande au guichet', loadComponent: () => import('./features/guichet/demande-accueil.component').then((m) => m.DemandeAccueilComponent) },
        ],
      },
      // Administration
      {
        path: 'admin',
        canActivate: [authGuard, roleGuard('ADMINISTRATEUR')],
        children: [
          { path: '', title: 'Statistiques', loadComponent: () => import('./features/admin/statistiques-admin.component').then((m) => m.StatistiquesAdminComponent) },
          { path: 'services', title: 'Services', loadComponent: () => import('./features/admin/services-admin.component').then((m) => m.ServicesAdminComponent) },
          { path: 'services/nouveau', title: 'Nouveau service', loadComponent: () => import('./features/admin/service-editeur.component').then((m) => m.ServiceEditeurComponent) },
          { path: 'services/:id', title: 'Modifier le service', loadComponent: () => import('./features/admin/service-editeur.component').then((m) => m.ServiceEditeurComponent) },
          { path: 'categories', title: 'Catégories', loadComponent: () => import('./features/admin/categories-admin.component').then((m) => m.CategoriesAdminComponent) },
          { path: 'comptes', title: 'Comptes', loadComponent: () => import('./features/admin/comptes-admin.component').then((m) => m.ComptesAdminComponent) },
          { path: 'assistant', title: 'Assistant virtuel', loadComponent: () => import('./features/admin/assistant-admin.component').then((m) => m.AssistantAdminComponent) },
          { path: 'audit', title: "Journal d'audit", loadComponent: () => import('./features/admin/audit-admin.component').then((m) => m.AuditAdminComponent) },
        ],
      },
      // Pages publiques, affichées avec la barre latérale quand on est connecté (sinon : cadre public, plus bas)
      { path: 'demarches', canMatch: [estConnecteMatch], title: 'Les démarches', loadComponent: () => import('./features/public/demarches.component').then((m) => m.DemarchesComponent) },
      { path: 'demarches/:id', canMatch: [estConnecteMatch], title: 'Détail de la démarche', loadComponent: () => import('./features/public/service-detail.component').then((m) => m.ServiceDetailComponent) },
      { path: 'aide', canMatch: [estConnecteMatch], title: 'Aide et support', loadComponent: () => import('./features/public/aide.component').then((m) => m.AideComponent) },
      { path: 'mentions-legales', canMatch: [estConnecteMatch], title: 'Mentions légales', loadComponent: () => import('./features/info/mentions-legales.component').then((m) => m.MentionsLegalesComponent) },
      { path: 'confidentialite', canMatch: [estConnecteMatch], title: 'Politique de confidentialité', loadComponent: () => import('./features/info/confidentialite.component').then((m) => m.ConfidentialiteComponent) },
    ],
  },

  // Tout le reste, dans le cadre du site (en-tête et pied de page)
  {
    path: '',
    loadComponent: () => import('./layout/site-shell.component').then((m) => m.SiteShellComponent),
    children: [
      { path: '', title: 'Accueil', loadComponent: () => import('./features/public/home.component').then((m) => m.HomeComponent) },
      { path: 'demarches', title: 'Les démarches', loadComponent: () => import('./features/public/demarches.component').then((m) => m.DemarchesComponent) },
      { path: 'demarches/:id', title: 'Détail de la démarche', loadComponent: () => import('./features/public/service-detail.component').then((m) => m.ServiceDetailComponent) },
      { path: 'aide', title: 'Aide et support', loadComponent: () => import('./features/public/aide.component').then((m) => m.AideComponent) },
      { path: 'mentions-legales', title: 'Mentions légales', loadComponent: () => import('./features/info/mentions-legales.component').then((m) => m.MentionsLegalesComponent) },
      { path: 'confidentialite', title: 'Politique de confidentialité', loadComponent: () => import('./features/info/confidentialite.component').then((m) => m.ConfidentialiteComponent) },

      { path: '**', title: 'Page introuvable', loadComponent: () => import('./features/not-found.component').then((m) => m.NotFoundComponent) },
    ],
  },
];
