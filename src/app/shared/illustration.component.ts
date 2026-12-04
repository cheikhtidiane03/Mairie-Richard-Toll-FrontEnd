import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Illustration abstraite (écran de téléphone et étiquettes) : propre à ce projet, sans photo ni image externe. */
@Component({
  selector: 'app-illustration',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 520 640" role="img" aria-label="Illustration : démarches en ligne sur téléphone">
      <circle cx="340" cy="250" r="210" fill="#4fb36f" />
      <circle cx="340" cy="250" r="118" fill="#ffffff" />
      <circle cx="430" cy="500" r="190" fill="#a8dcb9" opacity=".85" />
      <g transform="translate(120 210)">
        <rect width="230" height="330" rx="30" fill="#0a9a3c" />
        <rect x="26" y="38" width="178" height="82" rx="12" fill="#fff" opacity=".2" />
        <rect x="26" y="136" width="178" height="26" rx="8" fill="#fff" opacity=".2" />
        <rect x="26" y="172" width="178" height="26" rx="8" fill="#fff" opacity=".2" />
        <rect x="26" y="208" width="178" height="26" rx="8" fill="#fff" opacity=".2" />
        <rect x="26" y="262" width="178" height="40" rx="9" fill="#f9c933" />
        <text x="115" y="287" text-anchor="middle" font-size="15" font-weight="600" fill="#121212" font-family="Outfit, sans-serif">Faire une demande</text>
      </g>
      <g transform="translate(96 150) rotate(-4)">
        <rect width="236" height="54" rx="10" fill="#f9c933" />
        <text x="118" y="34" text-anchor="middle" font-size="19" font-weight="500" fill="#121212" font-family="Outfit, sans-serif">Démarches en ligne</text>
      </g>
      <g transform="translate(300 330) rotate(-14)">
        <rect width="200" height="42" rx="21" fill="#0b4d27" />
        <text x="100" y="27" text-anchor="middle" font-size="15" font-weight="600" fill="#fff" font-family="Outfit, sans-serif">Acte de naissance</text>
      </g>
      <g transform="translate(318 400) rotate(8)">
        <rect width="190" height="42" rx="21" fill="#f9c933" />
        <text x="95" y="27" text-anchor="middle" font-size="15" font-weight="600" fill="#121212" font-family="Outfit, sans-serif">Certificat de résidence</text>
      </g>
    </svg>
  `,
  styles: [`:host { display: block; } svg { width: 100%; height: auto; display: block; }`],
})
export class IllustrationComponent {}
