import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { DemandeResume, PageResponse, StatutDemande, TableauBordCitoyen } from '../models/api.models';
import { construireParams } from '../util/http-params';

@Injectable({ providedIn: 'root' })
export class CitoyenService {
  private readonly http = inject(HttpClient);
  private readonly base = APP_CONFIG.apiBase;

  tableauDeBord(): Observable<TableauBordCitoyen> {
    return this.http.get<TableauBordCitoyen>(`${this.base}/demandes/tableau-de-bord`);
  }

  demandes(statut: StatutDemande | null, page = 0, taille = 10): Observable<PageResponse<DemandeResume>> {
    return this.http.get<PageResponse<DemandeResume>>(`${this.base}/demandes`, {
      params: construireParams({ statut, page, taille }),
    });
  }
}
