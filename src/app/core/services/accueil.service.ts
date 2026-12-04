import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { PageResponse } from '../models/api.models';
import { DemandeDetail, Paiement } from '../models/demande.models';
import { CitoyenGuichet, CitoyenGuichetRequete, TableauBordAccueil } from '../models/guichet.models';
import { DemandeResume } from '../models/api.models';
import { lireErreur } from '../util/api-error';
import { enregistrerFichier } from '../util/fichiers';
import { construireParams } from '../util/http-params';
import { ToastService } from './toast.service';

/** Opérations propres à l'agent d'accueil (guichet). La saisie d'une demande passe par DemandeService (espace « accueil »). */
@Injectable({ providedIn: 'root' })
export class AccueilService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly base = `${APP_CONFIG.apiBase}/accueil`;

  tableauDeBord(): Observable<TableauBordAccueil> {
    return this.http.get<TableauBordAccueil>(`${this.base}/tableau-de-bord`);
  }

  rechercher(recherche: string, page = 0, taille = 20): Observable<PageResponse<CitoyenGuichet>> {
    return this.http.get<PageResponse<CitoyenGuichet>>(`${this.base}/citoyens`, { params: construireParams({ recherche, page, taille }) });
  }

  creerCitoyen(requete: CitoyenGuichetRequete): Observable<CitoyenGuichet> {
    return this.http.post<CitoyenGuichet>(`${this.base}/citoyens`, requete);
  }

  demandesDuCitoyen(citoyenId: number, page = 0, taille = 20): Observable<PageResponse<DemandeResume>> {
    return this.http.get<PageResponse<DemandeResume>>(`${this.base}/citoyens/${citoyenId}/demandes`, { params: construireParams({ page, taille }) });
  }

  creerDemande(citoyenId: number, serviceId: number): Observable<DemandeDetail> {
    return this.http.post<DemandeDetail>(`${this.base}/demandes`, { citoyenId, serviceId });
  }

  /** Encaisse en espèces : le montant doit correspondre aux frais de la démarche. */
  encaisser(demandeId: number, montant: number): Observable<Paiement> {
    return this.http.post<Paiement>(`${this.base}/demandes/${demandeId}/paiement-especes`, { montant });
  }

  telechargerRecu(demandeId: number): void {
    this.telecharger(`${this.base}/demandes/${demandeId}/recu`, `recu-demande-${demandeId}.pdf`);
  }

  telechargerDocument(demandeId: number, nomParDefaut: string): void {
    this.telecharger(`${this.base}/demandes/${demandeId}/document`, nomParDefaut);
  }

  telechargerPiece(demandeId: number, cle: string, nomParDefaut: string): void {
    this.telecharger(`${this.base}/demandes/${demandeId}/pieces/${encodeURIComponent(cle)}`, nomParDefaut);
  }

  private telecharger(url: string, nomParDefaut: string): void {
    this.http.get(url, { observe: 'response', responseType: 'blob' }).subscribe({
      next: (reponse: HttpResponse<Blob>) => enregistrerFichier(reponse, nomParDefaut),
      error: (err: unknown) => this.toast.erreur(lireErreur(err).message),
    });
  }
}
