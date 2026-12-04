import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, firstValueFrom, shareReplay, tap, throwError } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { AuthResponse, LoginRequest, MessageResponse, RegisterRequest, Role, Utilisateur } from '../models/api.models';
import { tokenStorage } from './token-storage';

const API = APP_CONFIG.apiBase;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly utilisateur = signal<Utilisateur | null>(null);
  private jeton: string | null = tokenStorage.lire()?.token ?? null;
  private renouvellement$: Observable<AuthResponse> | null = null;

  readonly user = this.utilisateur.asReadonly();
  readonly estConnecte = computed(() => this.utilisateur() !== null);
  readonly role = computed<Role | null>(() => this.utilisateur()?.role ?? null);
  readonly initiales = computed(() => {
    const u = this.utilisateur();
    return u ? (u.prenom.charAt(0) + u.nom.charAt(0)).toUpperCase() : '';
  });

  jetonAcces(): string | null {
    return this.jeton;
  }

  possedeSession(): boolean {
    return tokenStorage.lire() !== null;
  }

  /** Page d'accueil de chaque profil après connexion. */
  accueilPour(role: Role): string {
    switch (role) {
      case 'CITOYEN': return '/espace';
      case 'AGENT': return '/agent';
      case 'CHEF_SERVICE': return '/chef';
      case 'AGENT_ACCUEIL': return '/accueil';
      case 'ADMINISTRATEUR': return '/admin';
    }
  }

  connexion(requete: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/login`, requete).pipe(tap((r) => this.ouvrirSession(r)));
  }

  inscription(requete: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/register`, requete).pipe(tap((r) => this.ouvrirSession(r)));
  }

  motDePasseOublie(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${API}/auth/forgot-password`, { email });
  }

  reinitialiser(token: string, nouveauMotDePasse: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${API}/auth/reset-password`, { token, nouveauMotDePasse });
  }

  /** Au démarrage : si une session existe, la renouveler (rotation du jeton de renouvellement). */
  async restaurerSession(): Promise<void> {
    if (!tokenStorage.lire()) {
      return;
    }
    try {
      await firstValueFrom(this.renouveler());
    } catch {
      /* session expirée ou invalide : on reste déconnecté */
    }
  }

  /** Renouvelle les jetons ; les appels simultanés partagent une seule requête (le jeton tourne à chaque usage). */
  renouveler(): Observable<AuthResponse> {
    if (this.renouvellement$) {
      return this.renouvellement$;
    }
    const refreshToken = tokenStorage.lire()?.refreshToken;
    if (!refreshToken) {
      return throwError(() => new Error('Aucune session'));
    }
    this.renouvellement$ = this.http.post<AuthResponse>(`${API}/auth/refresh-token`, { refreshToken }).pipe(
      tap((r) => this.ouvrirSession(r)),
      catchError((err: unknown) => {
        // Un autre onglet a pu renouveler entre-temps : on n'efface que si le jeton stocké est toujours le nôtre
        if (tokenStorage.lire()?.refreshToken === refreshToken) {
          this.fermerSession();
        }
        return throwError(() => err);
      }),
      finalize(() => {
        this.renouvellement$ = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.renouvellement$;
  }

  deconnexion(): void {
    const refreshToken = tokenStorage.lire()?.refreshToken;
    this.fermerSession();
    if (refreshToken) {
      this.http.post(`${API}/auth/logout`, { refreshToken }).subscribe({ error: () => undefined });
    }
    void this.router.navigateByUrl('/');
  }

  /** Après modification du profil : met à jour le nom affiché dans l'en-tête. */
  mettreAJourIdentite(prenom: string, nom: string): void {
    this.utilisateur.update((u) => (u ? { ...u, prenom, nom } : u));
  }

  /** Session expirée en cours d'utilisation : retour à la connexion en gardant la page visée. */
  expirer(): void {
    this.fermerSession();
    void this.router.navigate(['/connexion'], { queryParams: { returnUrl: this.router.url, expire: 1 } });
  }

  private ouvrirSession(r: AuthResponse): void {
    this.jeton = r.token;
    tokenStorage.ecrire({ token: r.token, refreshToken: r.refreshToken });
    this.utilisateur.set({ id: r.id, nom: r.nom, prenom: r.prenom, email: r.email, role: r.role });
  }

  private fermerSession(): void {
    this.jeton = null;
    tokenStorage.effacer();
    this.utilisateur.set(null);
  }
}
