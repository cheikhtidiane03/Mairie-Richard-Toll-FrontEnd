import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { Categorie, ChampFormulaire, PageResponse, ServiceMunicipal } from '../models/api.models';
import { construireParams } from '../util/http-params';

export interface FiltreServices { recherche?: string; categorieId?: number | null; page?: number; taille?: number; }

/** Catalogue public : aucune connexion requise. */
@Injectable({ providedIn: 'root' })
export class CatalogueService {
  private readonly http = inject(HttpClient);
  private readonly base = APP_CONFIG.apiBase;

  categories(): Observable<Categorie[]> {
    return this.http.get<Categorie[]>(`${this.base}/categories`);
  }

  services(filtre: FiltreServices = {}): Observable<PageResponse<ServiceMunicipal>> {
    const params = construireParams({
      recherche: filtre.recherche?.trim(),
      categorieId: filtre.categorieId,
      page: filtre.page ?? 0,
      taille: filtre.taille ?? 20,
    });
    return this.http.get<PageResponse<ServiceMunicipal>>(`${this.base}/services`, { params });
  }

  service(id: number): Observable<ServiceMunicipal> {
    return this.http.get<ServiceMunicipal>(`${this.base}/services/${id}`);
  }

  /** Champs du formulaire, y compris les pièces justificatives à fournir (type FICHIER). */
  formulaire(id: number): Observable<ChampFormulaire[]> {
    return this.http.get<ChampFormulaire[]>(`${this.base}/services/${id}/formulaire`);
  }
}
