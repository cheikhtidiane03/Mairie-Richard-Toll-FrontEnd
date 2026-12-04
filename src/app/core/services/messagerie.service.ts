import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { MessageChat } from '../models/demande.models';
import { construireParams } from '../util/http-params';

/** Espace dans lequel on lit la messagerie : le citoyen et le personnel n'utilisent pas les mêmes routes. */
export type EspaceMessagerie = 'citoyen' | 'agent';

@Injectable({ providedIn: 'root' })
export class MessagerieService {
  private readonly http = inject(HttpClient);

  private url(demandeId: number, espace: EspaceMessagerie): string {
    return espace === 'agent'
      ? `${APP_CONFIG.apiBase}/agent/demandes/${demandeId}/messages`
      : `${APP_CONFIG.apiBase}/demandes/${demandeId}/messages`;
  }

  /** Messages plus récents que `apresId` (0 = depuis le début), du plus ancien au plus récent. */
  lire(demandeId: number, apresId = 0, taille = 100, espace: EspaceMessagerie = 'citoyen'): Observable<MessageChat[]> {
    return this.http.get<MessageChat[]>(this.url(demandeId, espace), { params: construireParams({ apresId, taille }) });
  }

  envoyer(demandeId: number, contenu: string, espace: EspaceMessagerie = 'citoyen'): Observable<MessageChat> {
    return this.http.post<MessageChat>(this.url(demandeId, espace), { contenu });
  }
}
