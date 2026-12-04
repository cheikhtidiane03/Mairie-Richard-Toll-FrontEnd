import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_CONFIG } from '../../core/config/app-config';
import { PageHeroComponent } from '../../shared/page-hero.component';

/** Politique de confidentialité : ce que la plateforme collecte réellement et pourquoi. À faire valider par la mairie. */
@Component({
  selector: 'app-confidentialite',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeroComponent],
  template: `
    <app-page-hero titre="Politique de confidentialité" [fil]="[{ label: 'Confidentialité' }]" />
    <div class="container texte">
      <p class="intro">
        La mairie de {{ commune }} utilise cette plateforme pour traiter vos démarches administratives. Cette page explique quelles données sont
        collectées, pourquoi, qui peut les consulter et comment exercer vos droits.
      </p>

      <h2>Responsable du traitement</h2>
      <p>La mairie de {{ commune }}, joignable à {{ contact.email }} ou au {{ contact.telephone }}.</p>

      <h2>Données collectées</h2>
      <ul>
        <li>Votre identité et vos coordonnées : nom, prénom, adresse électronique et, si vous le souhaitez, numéro de téléphone.</li>
        <li>Votre mot de passe, conservé uniquement sous forme chiffrée (jamais en clair).</li>
        <li>Les informations saisies dans les formulaires de démarche et les pièces justificatives que vous téléversez (PDF, JPEG ou PNG).</li>
        <li>Les messages échangés avec les agents au sujet d’une demande, et vos réclamations.</li>
        <li>Les références et montants de vos paiements. La plateforme ne conserve ni code secret ni identifiant de paiement mobile.</li>
        <li>Vos échanges avec l’assistant virtuel.</li>
        <li>Un journal technique des actions importantes (compte, adresse réseau, date), pour la sécurité et la traçabilité.</li>
      </ul>

      <h2>Pourquoi ces données</h2>
      <ul>
        <li>Instruire votre demande, vous informer de son avancement et vous remettre le document final.</li>
        <li>Encaisser les frais et vous délivrer un reçu.</li>
        <li>Sécuriser la plateforme et savoir qui a fait quoi en cas de problème.</li>
        <li>Établir des statistiques globales sur l’activité de la mairie, sans vous identifier.</li>
      </ul>

      <h2>Qui peut consulter vos données</h2>
      <p>
        Seuls les agents habilités de la mairie, dans la limite de leur service, accèdent à vos demandes. L’administrateur gère les comptes et consulte
        le journal des actions. Vos données ne sont ni vendues ni cédées à des fins commerciales.
      </p>

      <h2>Assistant virtuel</h2>
      <p>
        L’assistant répond à partir d’articles rédigés par la mairie. Lorsqu’il s’appuie sur un service d’intelligence artificielle externe,
        votre question lui est transmise pour produire la réponse. N’y saisissez donc aucune information personnelle sensible
        (numéro de pièce d’identité, coordonnées bancaires, etc.).
      </p>

      <h2>Durée de conservation</h2>
      <p>
        Vos données sont conservées le temps nécessaire au traitement de vos demandes et au respect des obligations de la mairie.
        Certaines données temporaires sont supprimées automatiquement : brouillons abandonnés, paiements en ligne non finalisés,
        anciennes conversations avec l’assistant et anciennes notifications.
      </p>

      <h2>Sécurité</h2>
      <p>
        L’accès est protégé par un compte personnel et des droits distincts selon les profils (citoyen, agent, chef de service, agent d’accueil,
        administrateur). Après plusieurs échecs de connexion, le compte est temporairement verrouillé. En production, les échanges sont chiffrés (HTTPS).
      </p>

      <h2>Stockage dans votre navigateur</h2>
      <p>
        Le site mémorise dans votre navigateur ce qui est nécessaire à votre session de connexion et à la conversation en cours avec l’assistant.
        Il n’utilise aucun cookie publicitaire ni traceur de suivi. Les polices de caractères et les icônes sont chargées depuis le service Google Fonts.
      </p>

      <h2>Vos droits</h2>
      <p>
        Vous pouvez consulter et corriger vos informations depuis la page « Mon profil ». Pour demander l’accès à vos données, leur rectification,
        leur suppression ou vous opposer à un traitement, écrivez à {{ contact.email }} ou présentez-vous au guichet de la mairie.
        Vous pouvez également saisir l’autorité sénégalaise chargée de la protection des données personnelles.
      </p>

      <p class="renvoi">Voir aussi les <a routerLink="/mentions-legales">mentions légales</a>.</p>
    </div>
  `,
  styles: [`
    .texte { max-width: 820px; padding-block: 36px 24px; }
    .intro { font-size: 1.05rem; }
    h2 { margin: 28px 0 8px; font-size: 1.35rem; }
    p { margin: 0 0 12px; }
    ul { margin: 0 0 12px; padding-left: 22px; }
    li { margin-bottom: 6px; }
    .renvoi { margin-top: 28px; color: var(--c-muted); }
  `],
})
export class ConfidentialiteComponent {
  protected readonly commune = APP_CONFIG.commune;
  protected readonly contact = APP_CONFIG.contact;
}
