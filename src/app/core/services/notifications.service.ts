import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { MessageResponse, NotificationInterne, PageResponse } from '../models/api.models';
import { construireParams } from '../util/http-params';

/** Notifications dans l'application (la cloche), pour tous les profils. */
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${APP_CONFIG.apiBase}/notifications`;

  compteur(): Observable<{ nonLues: number }> {
    return this.http.get<{ nonLues: number }>(`${this.base}/compteur`);
  }

  liste(page = 0, taille = 10, nonLuesSeulement = false): Observable<PageResponse<NotificationInterne>> {
    return this.http.get<PageResponse<NotificationInterne>>(this.base, {
      params: construireParams({ page, taille, nonLuesSeulement }),
    });
  }

  marquerLue(id: number): Observable<NotificationInterne> {
    return this.http.post<NotificationInterne>(`${this.base}/${id}/lue`, {});
  }

  toutLire(): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.base}/tout-lire`, {});
  }
}
