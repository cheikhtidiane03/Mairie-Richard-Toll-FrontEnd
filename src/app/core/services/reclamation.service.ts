import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { PageResponse } from '../models/api.models';
import { Reclamation, StatutReclamation } from '../models/demande.models';
import { construireParams } from '../util/http-params';

@Injectable({ providedIn: 'root' })
export class ReclamationService {
  private readonly http = inject(HttpClient);
  private readonly base = `${APP_CONFIG.apiBase}/demandes`;

  deposer(demandeId: number, objet: string, description: string): Observable<Reclamation> {
    return this.http.post<Reclamation>(`${this.base}/${demandeId}/reclamations`, { objet, description });
  }

  lister(statut: StatutReclamation | null = null, page = 0, taille = 20): Observable<PageResponse<Reclamation>> {
    return this.http.get<PageResponse<Reclamation>>(`${this.base}/reclamations`, {
      params: construireParams({ statut, page, taille }),
    });
  }
}
