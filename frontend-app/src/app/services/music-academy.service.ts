import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export type MusicInstrument = 'piano' | 'singing';

export interface MusicLessonStep {
  title: string;
  instruction: string;
  practice: string;
}

export interface MusicLesson {
  title: string;
  introduction: string;
  steps: MusicLessonStep[];
}

export interface SingingFeedbackRequest {
  tonic: string;
  targetSwara: string;
  samples: number;
  matchedSamples: number;
  accuracyPercent: number;
  averageCentsOff: number;
}

export interface SingingFeedback {
  headline: string;
  accuracySummary: string;
  whatWentWell: string;
  improveNext: string;
  nextExercise: string;
}

@Injectable({ providedIn: 'root' })
export class MusicAcademyService {
  private readonly apiUrl = 'http://localhost:3000/api/music';

  constructor(private http: HttpClient) {}

  generateLesson(instrument: MusicInstrument, level: string, goal: string): Observable<MusicLesson> {
    return this.http.post<MusicLesson>(
      `${this.apiUrl}/lesson`,
      { instrument, level, goal },
      { headers: this.authHeaders() }
    );
  }

  getSingingFeedback(request: SingingFeedbackRequest): Observable<SingingFeedback> {
    return this.http.post<SingingFeedback>(
      `${this.apiUrl}/singing-feedback`,
      request,
      { headers: this.authHeaders() }
    );
  }

  private authHeaders(): HttpHeaders {
    const token = typeof localStorage !== 'undefined'
      ? localStorage.getItem('accessToken')
      : null;
    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }
}
