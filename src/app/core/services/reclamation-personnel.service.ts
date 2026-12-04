import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { PageResponse } from '../models/api.models';
import { StatutReclamation } from '../models/demande.models';
import { ReclamationAgent } from '../models/personnel.models';
import { construireParams } from '../util/http-params';

@Injectable({ providedIn: 'root' })
export class ReclamationPersonnelService {
  private readonly http = inject(HttpClient);
  private readonly base = `${APP_CONFIG.apiBase}/agent/reclamations`;

  lister(statut: StatutReclamation | null, page = 0, taille = 20): Observable<PageResponse<ReclamationAgent>> {
    return this.http.get<PageResponse<ReclamationAgent>>(this.base, { params: construireParams({ statut, page, taille }) });
  }

  consulter(id: number): Observable<ReclamationAgent> {
    return this.http.get<ReclamationAgent>(`${this.base}/${id}`);
  }

  prendreEnCharge(id: number): Observable<ReclamationAgent> {
    return this.http.post<ReclamationAgent>(`${this.base}/${id}/prendre-en-charge`, {});
  }

  /** `fondee` : vrai si la réclamation est justifiée (traitée), faux sinon (non retenue). */
  repondre(id: number, reponse: string, fondee: boolean): Observable<ReclamationAgent> {
    return this.http.post<ReclamationAgent>(`${this.base}/${id}/repondre`, { reponse, fondee });
  }
}
