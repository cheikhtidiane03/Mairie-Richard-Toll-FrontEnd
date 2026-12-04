import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { MessageResponse } from '../models/api.models';
import { Profil } from '../models/demande.models';

@Injectable({ providedIn: 'root' })
export class ProfilService {
  private readonly http = inject(HttpClient);
  private readonly base = `${APP_CONFIG.apiBase}/profil`;

  consulter(): Observable<Profil> {
    return this.http.get<Profil>(this.base);
  }

  modifier(donnees: { nom: string; prenom: string; telephone: string }): Observable<Profil> {
    return this.http.put<Profil>(this.base, donnees);
  }

  changerMotDePasse(motDePasseActuel: string, nouveauMotDePasse: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.base}/mot-de-passe`, { motDePasseActuel, nouveauMotDePasse });
  }
}
