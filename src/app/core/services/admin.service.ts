import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { Categorie, ChampFormulaire, PageResponse, Role, ServiceMunicipal } from '../models/api.models';
import {
  Article, ArticleRequete, Audit, CategorieRequete, ChampRequete, FiltreAudit, PassageTeste, ServiceRequete, StatistiquesAdmin, UtilisateurAdmin,
} from '../models/admin.models';
import { construireParams } from '../util/http-params';

/** Toutes les opérations réservées à l'administrateur. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly base = `${APP_CONFIG.apiBase}/admin`;

  // ---- statistiques et audit
  statistiques(jours: number): Observable<StatistiquesAdmin> {
    return this.http.get<StatistiquesAdmin>(`${this.base}/statistiques`, { params: construireParams({ jours }) });
  }

  audit(filtre: FiltreAudit, page = 0, taille = 20): Observable<PageResponse<Audit>> {
    return this.http.get<PageResponse<Audit>>(`${this.base}/audit`, {
      params: construireParams({ acteur: filtre.acteur?.trim(), methode: filtre.methode, chemin: filtre.chemin?.trim(), echecs: filtre.echecs ? true : null, du: filtre.du, au: filtre.au, page, taille }),
    });
  }

  // ---- catégories (la liste est publique)
  categories(): Observable<Categorie[]> {
    return this.http.get<Categorie[]>(`${APP_CONFIG.apiBase}/categories`);
  }
  creerCategorie(r: CategorieRequete): Observable<Categorie> { return this.http.post<Categorie>(`${this.base}/categories`, r); }
  modifierCategorie(id: number, r: CategorieRequete): Observable<Categorie> { return this.http.put<Categorie>(`${this.base}/categories/${id}`, r); }
  supprimerCategorie(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/categories/${id}`); }

  // ---- services et formulaires
  services(recherche: string, categorieId: number | null, actif: boolean | null, page = 0, taille = 20): Observable<PageResponse<ServiceMunicipal>> {
    return this.http.get<PageResponse<ServiceMunicipal>>(`${this.base}/services`, {
      params: construireParams({ recherche: recherche.trim(), categorieId, actif, page, taille }),
    });
  }
  service(id: number): Observable<ServiceMunicipal> { return this.http.get<ServiceMunicipal>(`${this.base}/services/${id}`); }
  creerService(r: ServiceRequete): Observable<ServiceMunicipal> { return this.http.post<ServiceMunicipal>(`${this.base}/services`, r); }
  modifierService(id: number, r: ServiceRequete): Observable<ServiceMunicipal> { return this.http.put<ServiceMunicipal>(`${this.base}/services/${id}`, r); }
  basculerService(id: number, activer: boolean): Observable<ServiceMunicipal> {
    return this.http.patch<ServiceMunicipal>(`${this.base}/services/${id}/${activer ? 'activer' : 'desactiver'}`, {});
  }

  champs(serviceId: number): Observable<ChampFormulaire[]> { return this.http.get<ChampFormulaire[]>(`${this.base}/services/${serviceId}/champs`); }
  ajouterChamp(serviceId: number, r: ChampRequete): Observable<ChampFormulaire> { return this.http.post<ChampFormulaire>(`${this.base}/services/${serviceId}/champs`, r); }
  modifierChamp(serviceId: number, champId: number, r: ChampRequete): Observable<ChampFormulaire> {
    return this.http.put<ChampFormulaire>(`${this.base}/services/${serviceId}/champs/${champId}`, r);
  }
  supprimerChamp(serviceId: number, champId: number): Observable<void> { return this.http.delete<void>(`${this.base}/services/${serviceId}/champs/${champId}`); }

  // ---- comptes
  utilisateurs(recherche: string, role: Role | null, page = 0, taille = 20): Observable<PageResponse<UtilisateurAdmin>> {
    return this.http.get<PageResponse<UtilisateurAdmin>>(`${this.base}/utilisateurs`, { params: construireParams({ recherche: recherche.trim(), role, page, taille }) });
  }
  changerRole(id: number, role: Role): Observable<UtilisateurAdmin> { return this.http.put<UtilisateurAdmin>(`${this.base}/utilisateurs/${id}/role`, { role }); }
  definirCategories(id: number, categorieIds: number[]): Observable<UtilisateurAdmin> {
    return this.http.put<UtilisateurAdmin>(`${this.base}/utilisateurs/${id}/categories`, { categorieIds });
  }
  basculerCompte(id: number, activer: boolean): Observable<UtilisateurAdmin> {
    return this.http.patch<UtilisateurAdmin>(`${this.base}/utilisateurs/${id}/${activer ? 'activer' : 'desactiver'}`, {});
  }

  // ---- base de connaissances de l'assistant
  articles(actif: boolean | null, page = 0, taille = 20): Observable<PageResponse<Article>> {
    return this.http.get<PageResponse<Article>>(`${this.base}/chatbot/connaissances`, { params: construireParams({ actif, page, taille }) });
  }
  creerArticle(r: ArticleRequete): Observable<Article> { return this.http.post<Article>(`${this.base}/chatbot/connaissances`, r); }
  modifierArticle(id: number, r: ArticleRequete): Observable<Article> { return this.http.put<Article>(`${this.base}/chatbot/connaissances/${id}`, r); }
  supprimerArticle(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/chatbot/connaissances/${id}`); }
  basculerArticle(id: number, activer: boolean): Observable<Article> {
    return this.http.patch<Article>(`${this.base}/chatbot/connaissances/${id}/${activer ? 'activer' : 'desactiver'}`, {});
  }
  tester(question: string): Observable<PassageTeste[]> {
    return this.http.get<PassageTeste[]>(`${this.base}/chatbot/tester`, { params: construireParams({ question }) });
  }
}
