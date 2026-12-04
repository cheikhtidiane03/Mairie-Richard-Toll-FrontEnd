
import { Injectable, computed, effect, signal } from '@angular/core';

import {
  ACCENTS,
  ACCENT_PAR_DEFAUT,
  CLE_ACCENT,
  CLE_MODE,
  ModeTheme,
  autreMode,
  modeValide,
} from './theme';

function lire(cle: string): string | null {
  try {
    return localStorage.getItem(cle);
  } catch {
    return null;
  }
}

function ecrire(cle: string, valeur: string): void {
  try {
    localStorage.setItem(cle, valeur);
  } catch {
    // Le choix reste actif pendant la session.
  }
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly mode = signal<ModeTheme>('clair');

  readonly accent = signal<string>('vert');

  readonly sombre = computed(() => this.mode() === 'sombre');

  constructor() {
    const systemeSombre =
      typeof matchMedia === 'function' &&
      matchMedia('(prefers-color-scheme: dark)').matches;

    this.mode.set(
      modeValide(lire(CLE_MODE), systemeSombre),
    );

    const accentMemorise = lire(CLE_ACCENT);

    const accentValide = ACCENTS.find(
      (a) => a.id === accentMemorise,
    );

    this.accent.set(accentValide?.id ?? 'vert');

    effect(() => {
      document.documentElement.setAttribute(
        'data-theme',
        this.mode(),
      );
    });

    effect(() => {
      const couleur =
        ACCENTS.find((a) => a.id === this.accent())?.couleur
        ?? ACCENT_PAR_DEFAUT;

      document.documentElement.style.setProperty(
        '--c-accent',
        couleur,
      );

      document.documentElement.style.setProperty(
        '--c-green',
        couleur,
      );
    });
  }

  choisirMode(mode: ModeTheme): void {
    this.mode.set(mode);
    ecrire(CLE_MODE, mode);
  }

  choisirAccent(accent: string): void {
    const existe = ACCENTS.some((a) => a.id === accent);

    if (!existe) {
      return;
    }

    this.accent.set(accent);
    ecrire(CLE_ACCENT, accent);
  }

  basculer(): void {
    this.choisirMode(autreMode(this.mode()));
  }
}
