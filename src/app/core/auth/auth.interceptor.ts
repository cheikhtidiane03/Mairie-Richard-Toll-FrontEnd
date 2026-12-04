import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { AuthService } from './auth.service';

/**
 * Ajoute le jeton aux appels de l'API ; sur un 401, renouvelle la session une fois et rejoue l'appel.
 * Les routes /api/auth/* (connexion, renouvellement...) n'ont besoin ni de l'un ni de l'autre.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const estApi = req.url.startsWith(APP_CONFIG.apiBase + '/');
  const estAuthPublique = req.url.startsWith(APP_CONFIG.apiBase + '/auth/') && !req.url.endsWith('/auth/me');
  if (!estApi || estAuthPublique) {
    return next(req);
  }

  const avecJeton = (r: HttpRequest<unknown>): HttpRequest<unknown> => {
    const jeton = auth.jetonAcces();
    return jeton ? r.clone({ setHeaders: { Authorization: `Bearer ${jeton}` } }) : r;
  };

  return next(avecJeton(req)).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && auth.possedeSession()) {
        return auth.renouveler().pipe(
          switchMap(() => next(avecJeton(req))),
          catchError((erreurRenouvellement: unknown) => {
            auth.expirer();
            return throwError(() => erreurRenouvellement);
          }),
        );
      }
      return throwError(() => err);
    }),
  );
};
