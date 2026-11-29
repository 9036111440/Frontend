import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import type { Observable } from 'rxjs';

export type CareerCompany =
  | 'Infosys'
  | 'TCS'
  | 'Wipro'
  | 'Cognizant (CTS)'
  | 'LTIMindtree (LTM)'
  | 'Capgemini';

export type CareerRole =
  | 'Software Developer'
  | 'Frontend Developer'
  | 'Java Developer'
  | 'Python Developer'
  | 'QA / Manual Tester'
  | 'Automation Tester'
  | 'Data Analyst';

export interface CareerMcq {
  question: string;
  topic: string;
  options: { A: string; B: string; C: string; D: string };
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export interface CareerMcqResponse {
  questions: CareerMcq[];
  company: string;
  role: string;
}

export interface MockInterviewTurn {
  question: string;
  answer: string;
}

export interface MockInterviewEvaluation {
  overallScore: number;
  strengths: string[];
  improvements: string[];
  technicalFeedback: string;
  communicationFeedback: string;
  recommendation: 'Ready for more practice' | 'Almost there' | 'Keep practising';
}

@Injectable({ providedIn: 'root' })
export class CareerService {
  private readonly apiUrl = 'http://localhost:3000/api/career';

  constructor(private http: HttpClient) {}

  private authHeaders(): HttpHeaders {
    const token = typeof localStorage !== 'undefined'
      ? localStorage.getItem('accessToken')
      : null;

    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }

  generateInterviewQuestions(request: {
    company: CareerCompany;
    role: CareerRole;
    level: 'beginner' | 'intermediate';
  }): Observable<CareerMcqResponse> {
    return this.http.post<CareerMcqResponse>(
      `${this.apiUrl}/interview-prep/questions`,
      request,
      { headers: this.authHeaders() }
    );
  }

  prepareMockInterview(
    resume: File,
    jobDescription: string,
    company: string,
    role: string
  ): Observable<{ resumeText: string; firstQuestion: string }> {
    const form = new FormData();
    form.append('resume', resume);
    form.append('jobDescription', jobDescription);
    form.append('company', company);
    form.append('role', role);

    // Do not set Content-Type manually; the browser adds the multipart boundary.
    return this.http.post<{ resumeText: string; firstQuestion: string }>(
      `${this.apiUrl}/mock-interview/prepare`,
      form,
      { headers: this.authHeaders() }
    );
  }

  getNextMockQuestion(request: {
    resumeText: string;
    jobDescription: string;
    company: string;
    role: string;
    questionNumber: number;
    history: MockInterviewTurn[];
  }): Observable<{ question: string; focus: string }> {
    return this.http.post<{ question: string; focus: string }>(
      `${this.apiUrl}/mock-interview/next-question`,
      request,
      { headers: this.authHeaders() }
    );
  }

  evaluateMockInterview(request: {
    resumeText: string;
    jobDescription: string;
    company: string;
    role: string;
    history: MockInterviewTurn[];
  }): Observable<MockInterviewEvaluation> {
    return this.http.post<MockInterviewEvaluation>(
      `${this.apiUrl}/mock-interview/evaluate`,
      request,
      { headers: this.authHeaders() }
    );
  }
}
