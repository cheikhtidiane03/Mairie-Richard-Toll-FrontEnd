import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ACCENTS, MODES } from '../core/theme/theme';
import { ThemeService } from '../core/theme/theme.service';

/** Bouton « palette » : choix du thème (clair, sombre, système) et de la couleur d'accent. */
@Component({
  selector: 'app-apparence',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  host: { '(document:click)': 'clicExterieur($event)', '(keydown.escape)': 'ouvert.set(false)' },
  template: `
    <button type="button" class="declencheur" (click)="ouvert.set(!ouvert())" aria-haspopup="dialog" [attr.aria-expanded]="ouvert()"
            aria-label="Apparence : thème et couleur" title="Apparence">
      <mat-icon>palette</mat-icon>
    </button>
    @if (ouvert()) {
      <div class="panneau" role="dialog" aria-label="Apparence">
        <p class="titre">Thème</p>
        <div class="modes" role="radiogroup" aria-label="Thème">
          @for (m of modes; track m.id) {
            <button type="button" role="radio" class="mode" [class.actif]="theme.mode() === m.id" [attr.aria-checked]="theme.mode() === m.id" (click)="theme.choisirMode(m.id)">
              <mat-icon>{{ m.icone }}</mat-icon><span>{{ m.libelle }}</span>
            </button>
          }
        </div>
        <p class="titre">Couleur d’accent</p>
        <div class="accents" role="radiogroup" aria-label="Couleur d’accent">
          @for (a of accents; track a.id) {
            <button type="button" role="radio" class="teinte" [style.background]="a.couleur" [attr.aria-checked]="theme.accent() === a.id"
                    [attr.aria-label]="a.libelle" [title]="a.libelle" (click)="theme.choisirAccent(a.id)">
              @if (theme.accent() === a.id) { <mat-icon>check</mat-icon> }
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    :host { position: relative; display: inline-block; }
    .declencheur { display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--c-line); border-radius: 12px; background: var(--c-card); color: var(--c-ink); cursor: pointer; }
    .declencheur:hover { background: var(--c-surface); }
    .panneau { position: absolute; top: calc(100% + 10px); right: 0; z-index: 80; width: 280px; max-width: calc(100vw - 24px); padding: 16px; border: 1px solid var(--c-line); border-radius: 16px; background: var(--c-card); box-shadow: 0 12px 34px rgba(0, 0, 0, .22); }
    .titre { margin: 0 0 8px; color: var(--c-muted); font-size: .8rem; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; }
    .modes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 16px; }
    .mode { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 4px; border: 1px solid var(--c-line); border-radius: 12px; background: var(--c-card); color: var(--c-ink); font: inherit; font-size: .85rem; cursor: pointer; }
    .mode.actif { border-color: var(--c-green); background: var(--c-mint); color: var(--c-accent-ink); font-weight: 600; }
    .accents { display: flex; flex-wrap: wrap; gap: 10px; }
    .teinte { display: grid; place-items: center; width: 36px; height: 36px; border: 3px solid transparent; border-radius: 50%; color: #fff; cursor: pointer; box-shadow: 0 0 0 1px var(--c-line); }
    .teinte[aria-checked='true'] { border-color: var(--c-card); box-shadow: 0 0 0 2px var(--c-ink); }
    .teinte mat-icon { width: 18px; height: 18px; font-size: 18px; }
  `],
})
export class ApparenceComponent {
  protected readonly theme = inject(ThemeService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly modes = MODES;
  protected readonly accents = ACCENTS;
  readonly ouvert = signal(false);

  clicExterieur(event: Event): void {
    if (this.ouvert() && !this.element.nativeElement.contains(event.target as Node)) {
      this.ouvert.set(false);
    }
  }
}
