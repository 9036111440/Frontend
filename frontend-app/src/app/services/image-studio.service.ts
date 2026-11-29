import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export type ImageArtStyle =
  | 'anime'
  | 'watercolor'
  | 'digital-art'
  | 'photorealistic'
  | '3d-render'
  | 'storybook'
  | 'pixel-art';

export type ImageAspectRatio = 'square' | 'landscape' | 'portrait';
export type ImageQuality = 'low' | 'medium' | 'high';

export interface GenerateImageRequest {
  prompt: string;
  style: ImageArtStyle;
  aspectRatio: ImageAspectRatio;
  quality: ImageQuality;
}

export interface GenerateImageResponse {
  imageBase64: string;
  mimeType: string;
  prompt: string;
  model: string;
  size: string;
  quality: ImageQuality;
  steps?: number;
}

@Injectable({ providedIn: 'root' })
export class ImageStudioService {
  // Image generation runs on your backend through Cloudflare Workers ECHOVERSE NOVA.
  // Update this URL when deploying your backend.
  private readonly apiUrl = 'http://localhost:3000/api/image-studio';

  constructor(private http: HttpClient) {}

  generateImage(request: GenerateImageRequest): Observable<GenerateImageResponse> {
    const token = typeof localStorage !== 'undefined'
      ? localStorage.getItem('accessToken')
      : null;

    const headers = token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();

    return this.http.post<GenerateImageResponse>(
      `${this.apiUrl}/generate`,
      request,
      { headers, withCredentials: true }
    );
  }
}
