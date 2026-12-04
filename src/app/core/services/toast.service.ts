import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

/** Petits messages temporaires en bas d'écran. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly snackBar = inject(MatSnackBar);

  succes(message: string): void {
    this.snackBar.open(message, 'Fermer', { duration: 4000, panelClass: 'toast-succes' });
  }

  erreur(message: string): void {
    this.snackBar.open(message, 'Fermer', { duration: 7000, panelClass: 'toast-erreur' });
  }
}
