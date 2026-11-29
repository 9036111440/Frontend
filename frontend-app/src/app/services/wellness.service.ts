import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export type WellnessActivity = 'meditation' | 'workout';

export interface WellnessRequest {
  activity: WellnessActivity;
  durationMinutes: 15 | 30 | 45;
  focus: string;
  fitnessLevel: 'beginner' | 'intermediate';
}

export interface WellnessStep {
  title: string;
  description: string;
  durationSeconds: number;
  kind:
    | 'breathing'
    | 'mindfulness'
    | 'reflection'
    | 'warmup'
    | 'exercise'
    | 'rest'
    | 'cooldown';
}

export interface WellnessPlan {
  title: string;
  introduction: string;
  safetyNote: string;
  steps: WellnessStep[];
}

export interface WellnessPlanResponse {
  plan: WellnessPlan;
  totalDurationSeconds: number;
  model?: string;
}

@Injectable({
  providedIn: 'root'
})
export class WellnessService {
  /*
   * Local development URL.
   * When deploying, replace this with your deployed backend URL:
   * https://your-backend-domain.com/api/wellness
   */
  private readonly apiUrl = 'http://localhost:3000/api/wellness';

  constructor(private http: HttpClient) {}

  generatePlan(request: WellnessRequest): Observable<WellnessPlanResponse> {
    const token =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem('accessToken')
        : null;

    const headers = token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();

    return this.http.post<WellnessPlanResponse>(
      `${this.apiUrl}/plan`,
      request,
      { headers }
    );
  }
}
