import { Pipe, PipeTransform } from '@angular/core';

/** 0 devient « Gratuit », 2000 devient « 2 000 FCFA ». */
@Pipe({ name: 'fcfa' })
export class FcfaPipe implements PipeTransform {
  transform(valeur: number | null | undefined): string {
    if (valeur === null || valeur === undefined) {
      return '';
    }
    if (valeur === 0) {
      return 'Gratuit';
    }
    return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(valeur) + ' FCFA';
  }
}
