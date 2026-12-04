import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ThemeService } from '../core/theme/theme.service';

/** Bouton soleil / lune : bascule entre le thème clair et le thème sombre. */
@Component({
  selector: 'app-bascule-theme',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <button type="button" class="bascule" [class.sombre]="theme.sombre()" (click)="theme.basculer()" [attr.aria-pressed]="theme.sombre()"
            [attr.aria-label]="theme.sombre() ? 'Passer au thème clair' : 'Passer au thème sombre'"
            [attr.title]="theme.sombre() ? 'Passer au thème clair' : 'Passer au thème sombre'">
      <mat-icon>{{ theme.sombre() ? 'dark_mode' : 'light_mode' }}</mat-icon>
    </button>
  `,
  styles: [`
    .bascule { display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--c-line); border-radius: 12px; background: var(--c-card); color: #e8890c; cursor: pointer; }
    .bascule:hover { background: var(--c-surface); }
    .bascule.sombre { color: #9db4ff; }
  `],
})
export class BasculeThemeComponent {
  protected readonly theme = inject(ThemeService);
}
