import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { PageResponse, StatutDemande } from '../models/api.models';
import {
  AgentCharge, ComplementRequete, DemandeAgentDetail, DemandeAgentResume, FiltreAffectation, NonLusPersonnel, TableauBordAgent, TableauBordChef,
} from '../models/personnel.models';
import { lireErreur } from '../util/api-error';
import { enregistrerFichier } from '../util/fichiers';
import { construireParams } from '../util/http-params';
import { ToastService } from './toast.service';

/** Opérations du personnel (agent, chef de service) sur les demandes de leur périmètre. */
@Injectable({ providedIn: 'root' })
export class PersonnelService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly api = APP_CONFIG.apiBase;
  private readonly base = `${APP_CONFIG.apiBase}/agent/demandes`;

  lister(statut: StatutDemande | null, affectation: FiltreAffectation | null, page = 0, taille = 20): Observable<PageResponse<DemandeAgentResume>> {
    return this.http.get<PageResponse<DemandeAgentResume>>(this.base, { params: construireParams({ statut, affectation, page, taille }) });
  }

  consulter(id: number): Observable<DemandeAgentDetail> {
    return this.http.get<DemandeAgentDetail>(`${this.base}/${id}`);
  }

  prendreEnCharge(id: number): Observable<DemandeAgentDetail> {
    return this.http.post<DemandeAgentDetail>(`${this.base}/${id}/prendre-en-charge`, {});
  }

  demanderComplement(id: number, requete: ComplementRequete): Observable<DemandeAgentDetail> {
    return this.http.post<DemandeAgentDetail>(`${this.base}/${id}/demander-complement`, requete);
  }

  valider(id: number, fichier: File): Observable<DemandeAgentDetail> {
    const donnees = new FormData();
    donnees.append('fichier', fichier, fichier.name);
    return this.http.post<DemandeAgentDetail>(`${this.base}/${id}/valider`, donnees);
  }

  rejeter(id: number, motif: string): Observable<DemandeAgentDetail> {
    return this.http.post<DemandeAgentDetail>(`${this.base}/${id}/rejeter`, { motif });
  }

  // ---- chef de service
  agents(): Observable<AgentCharge[]> {
    return this.http.get<AgentCharge[]>(`${this.api}/chef/agents`);
  }

  affecter(id: number, agentId: number): Observable<DemandeAgentDetail> {
    return this.http.put<DemandeAgentDetail>(`${this.api}/chef/demandes/${id}/agent`, { agentId });
  }

  tableauChef(jours: number): Observable<TableauBordChef> {
    return this.http.get<TableauBordChef>(`${this.api}/chef/tableau-de-bord`, { params: construireParams({ jours }) });
  }

  tableauAgent(): Observable<TableauBordAgent> {
    return this.http.get<TableauBordAgent>(`${this.api}/agent/tableau-de-bord`);
  }

  messagesNonLus(): Observable<NonLusPersonnel> {
    return this.http.get<NonLusPersonnel>(`${this.api}/agent/messages/non-lus`);
  }

  // ---- fichiers
  telechargerPiece(id: number, cle: string, nomParDefaut: string): void {
    this.telecharger(`${this.base}/${id}/pieces/${encodeURIComponent(cle)}`, nomParDefaut);
  }

  telechargerDocument(id: number, nomParDefaut: string): void {
    this.telecharger(`${this.base}/${id}/document`, nomParDefaut);
  }

  private telecharger(url: string, nomParDefaut: string): void {
    this.http.get(url, { observe: 'response', responseType: 'blob' }).subscribe({
      next: (reponse: HttpResponse<Blob>) => enregistrerFichier(reponse, nomParDefaut),
      error: (err: unknown) => this.toast.erreur(lireErreur(err).message),
    });
  }
}
