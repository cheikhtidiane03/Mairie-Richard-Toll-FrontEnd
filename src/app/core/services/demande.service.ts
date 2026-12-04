import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { DemandeDetail, MoyenPaiement, Paiement } from '../models/demande.models';
import { enregistrerFichier } from '../util/fichiers';
import { lireErreur } from '../util/api-error';
import { ToastService } from './toast.service';

/** Espace dans lequel on agit sur une demande : le citoyen lui-même, ou l'agent d'accueil à sa place. */
export type EspaceDemande = 'citoyen' | 'accueil';

/** Toutes les opérations sur une demande de citoyen (par lui-même ou depuis le guichet). */
@Injectable({ providedIn: 'root' })
export class DemandeService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly base = `${APP_CONFIG.apiBase}/demandes`;

  private racine(espace: EspaceDemande): string {
    return espace === 'accueil' ? `${APP_CONFIG.apiBase}/accueil/demandes` : this.base;
  }

  creer(serviceId: number): Observable<DemandeDetail> {
    return this.http.post<DemandeDetail>(this.base, { serviceId });
  }

  consulter(id: number, espace: EspaceDemande = 'citoyen'): Observable<DemandeDetail> {
    return this.http.get<DemandeDetail>(`${this.racine(espace)}/${id}`);
  }

  enregistrerReponses(id: number, reponses: Record<string, string>, espace: EspaceDemande = 'citoyen'): Observable<DemandeDetail> {
    return this.http.patch<DemandeDetail>(`${this.racine(espace)}/${id}/reponses`, { reponses });
  }

  televerser(id: number, cle: string, fichier: File, espace: EspaceDemande = 'citoyen'): Observable<DemandeDetail> {
    const donnees = new FormData();
    donnees.append('fichier', fichier, fichier.name);
    return this.http.post<DemandeDetail>(`${this.racine(espace)}/${id}/pieces/${encodeURIComponent(cle)}`, donnees);
  }

  supprimerPiece(id: number, cle: string, espace: EspaceDemande = 'citoyen'): Observable<DemandeDetail> {
    return this.http.delete<DemandeDetail>(`${this.racine(espace)}/${id}/pieces/${encodeURIComponent(cle)}`);
  }

  soumettre(id: number, espace: EspaceDemande = 'citoyen'): Observable<DemandeDetail> {
    return this.http.post<DemandeDetail>(`${this.racine(espace)}/${id}/soumettre`, {});
  }

  renvoyer(id: number, espace: EspaceDemande = 'citoyen'): Observable<DemandeDetail> {
    return this.http.post<DemandeDetail>(`${this.racine(espace)}/${id}/renvoyer`, {});
  }

  supprimer(id: number, espace: EspaceDemande = 'citoyen'): Observable<void> {
    return this.http.delete<void>(`${this.racine(espace)}/${id}`);
  }

  // ---- paiement
  paiement(id: number): Observable<Paiement> {
    return this.http.get<Paiement>(`${this.base}/${id}/paiement`);
  }

  initierPaiement(id: number, moyen: MoyenPaiement): Observable<Paiement> {
    return this.http.post<Paiement>(`${this.base}/${id}/paiement`, { moyen });
  }

  annulerPaiement(id: number): Observable<Paiement> {
    return this.http.post<Paiement>(`${this.base}/${id}/paiement/annuler`, {});
  }

  // ---- fichiers : téléchargement avec le jeton, puis enregistrement par le navigateur
  telechargerPiece(id: number, cle: string, nomParDefaut: string, espace: EspaceDemande = 'citoyen'): void {
    this.telecharger(`${this.racine(espace)}/${id}/pieces/${encodeURIComponent(cle)}`, nomParDefaut);
  }

  telechargerDocument(id: number, nomParDefaut: string): void {
    this.telecharger(`${this.base}/${id}/document`, nomParDefaut);
  }

  telechargerRecu(id: number): void {
    this.telecharger(`${this.base}/${id}/paiement/recu`, `recu-demande-${id}.pdf`);
  }

  private telecharger(url: string, nomParDefaut: string): void {
    this.http.get(url, { observe: 'response', responseType: 'blob' }).subscribe({
      next: (reponse: HttpResponse<Blob>) => enregistrerFichier(reponse, nomParDefaut),
      error: (err: unknown) => this.toast.erreur(lireErreur(err).message),
    });
  }
}
