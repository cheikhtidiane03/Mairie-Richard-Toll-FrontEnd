import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { ConversationChatbot, EscaladeReponse, ReponseChatbot } from '../models/chatbot.models';

/** Assistant virtuel : ouvert aux visiteurs comme aux citoyens connectés. */
@Injectable({ providedIn: 'root' })
export class ChatbotService {
  private readonly http = inject(HttpClient);
  private readonly base = `${APP_CONFIG.apiBase}/chatbot`;

  envoyer(message: string, conversationId: string | null): Observable<ReponseChatbot> {
    const corps: { message: string; conversationId?: string } = { message };
    if (conversationId) {
      corps.conversationId = conversationId;
    }
    return this.http.post<ReponseChatbot>(`${this.base}/messages`, corps);
  }

  conversation(id: string): Observable<ConversationChatbot> {
    return this.http.get<ConversationChatbot>(`${this.base}/conversations/${encodeURIComponent(id)}`);
  }

  /** Avec `demandeId`, le message est déposé dans la messagerie de cette demande (citoyen connecté seulement). */
  escalader(conversationId: string, message: string, demandeId: number | null): Observable<EscaladeReponse> {
    const corps: { message: string; demandeId?: number } = { message };
    if (demandeId !== null) {
      corps.demandeId = demandeId;
    }
    return this.http.post<EscaladeReponse>(`${this.base}/conversations/${encodeURIComponent(conversationId)}/escalade`, corps);
  }
}
