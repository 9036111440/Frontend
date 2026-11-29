import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface LanguageMentorTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface LanguageMentorRequest {
  language: 'hindi' | 'french' | 'japanese';
  level: 'beginner';
  lessonTitle: string;
  conversation: LanguageMentorTurn[];
}

export interface LanguageMentorResponse {
  reply: string;
  language: string;
  model?: string;
}

@Injectable({ providedIn: 'root' })
export class LanguageAcademyService {
  private readonly apiUrl = 'http://localhost:3000/api/language';

  constructor(private http: HttpClient) {}

  mentor(request: LanguageMentorRequest): Observable<LanguageMentorResponse> {
    const token = typeof localStorage !== 'undefined'
      ? localStorage.getItem('accessToken')
      : null;

    const headers = token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();

    return this.http.post<LanguageMentorResponse>(
      `${this.apiUrl}/mentor`,
      request,
      {
        headers,
        withCredentials: true
      }
    );
  }
}
