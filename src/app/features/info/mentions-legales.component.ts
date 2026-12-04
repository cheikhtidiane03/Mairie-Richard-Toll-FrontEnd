import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_CONFIG } from '../../core/config/app-config';
import { PageHeroComponent } from '../../shared/page-hero.component';

/** Mentions légales du site. Les passages surlignés sont à compléter par la mairie avant la mise en ligne. */
@Component({
  selector: 'app-mentions-legales',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeroComponent],
  template: `
    <app-page-hero titre="Mentions légales" [fil]="[{ label: 'Mentions légales' }]" />
    <div class="container texte">
      <h2>Éditeur du site</h2>
      <p>
        Mairie de {{ commune }}, commune de {{ commune }}, département de Dagana, région de Saint-Louis (Sénégal).<br />
        Adresse : <span class="a-completer">[adresse postale de la mairie]</span><br />
        Téléphone : {{ contact.telephone }}<br />
        Courriel : {{ contact.email }}
      </p>

      <h2>Directeur de la publication</h2>
      <p>Le Maire de la commune de {{ commune }} : <span class="a-completer">[nom du Maire]</span>.</p>

      <h2>Conception et développement</h2>
      <p>
        Cette plateforme a été conçue et développée par Cheikh Tidiane Ba, dans le cadre d’un projet de fin d’études de Licence professionnelle
        en Génie logiciel à l’Institut Supérieur d’Informatique (ISI).
      </p>

      <h2>Hébergement</h2>
      <p><span class="a-completer">[nom et adresse de l’hébergeur du site]</span></p>

      <h2>Propriété intellectuelle</h2>
      <p>
        Les textes, illustrations, logos et éléments d’interface de ce site sont la propriété de la mairie de {{ commune }} ou de leurs auteurs.
        Toute reproduction sans autorisation préalable est interdite, en dehors de l’usage privé.
      </p>

      <h2>Responsabilité</h2>
      <p>
        Les informations publiées sur les démarches (pièces à fournir, frais, délais) sont données à titre indicatif et peuvent évoluer.
        En cas de doute, contactez la mairie ou utilisez la messagerie d’une demande en cours.
        La mairie ne peut être tenue responsable d’une interruption momentanée du service pour cause de maintenance ou d’incident technique.
      </p>

      <h2>Données personnelles</h2>
      <p>Le traitement de vos données est détaillé dans la <a routerLink="/confidentialite">politique de confidentialité</a>.</p>
    </div>
  `,
  styles: [`
    .texte { max-width: 820px; padding-block: 36px 24px; }
    h2 { margin: 28px 0 8px; font-size: 1.35rem; }
    h2:first-child { margin-top: 0; }
    p { margin: 0 0 12px; }
  `],
})
export class MentionsLegalesComponent {
  protected readonly commune = APP_CONFIG.commune;
  protected readonly contact = APP_CONFIG.contact;
}
