import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Output
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  GenerateImageRequest,
  ImageAspectRatio,
  ImageArtStyle,
  ImageQuality,
  ImageStudioService
} from '../services/image-studio.service';

interface ArtworkItem {
  id: string;
  prompt: string;
  style: ImageArtStyle;
  aspectRatio: ImageAspectRatio;
  dataUrl: string;
  createdAt: Date;
  fileName: string;
}

@Component({
  selector: 'app-image-studio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './image-studio-component.html',
  styleUrl: './image-studio-component.scss'
})
export class ImageStudioComponent {
  @Output() backToWorkspaces = new EventEmitter<void>();

  prompt = '';
  selectedStyle: ImageArtStyle = 'anime';
  selectedAspectRatio: ImageAspectRatio = 'square';
  selectedQuality: ImageQuality = 'medium';
  isGenerating = false;
  errorMessage = '';
  noticeMessage = '';
  currentArtwork: ArtworkItem | null = null;
  recentArtworks: ArtworkItem[] = [];

  readonly promptExamples = [
    'A young anime explorer standing on a floating island above the clouds, sunrise, magical atmosphere',
    'A cozy Japanese street at night in the rain, glowing lanterns, cinematic reflections',
    'A futuristic Indian city with lush rooftop gardens and flying electric vehicles',
    'A tiny fox spirit reading a book beneath a cherry blossom tree, whimsical storybook art'
  ];

  readonly styleOptions: Array<{ value: ImageArtStyle; label: string; icon: string; hint: string }> = [
    { value: 'anime', label: 'Anime', icon: '✦', hint: 'Expressive characters and cinematic colour' },
    { value: 'digital-art', label: 'Digital art', icon: '◈', hint: 'Detailed concept art and illustrations' },
    { value: 'watercolor', label: 'Watercolor', icon: '❀', hint: 'Soft washes and paper texture' },
    { value: 'photorealistic', label: 'Photorealistic', icon: '◎', hint: 'Natural light and realistic detail' },
    { value: '3d-render', label: '3D render', icon: '⬡', hint: 'Polished depth and dimensional forms' },
    { value: 'storybook', label: 'Storybook', icon: '♡', hint: 'Gentle illustrated fairytale style' },
    { value: 'pixel-art', label: 'Pixel art', icon: '▦', hint: 'Retro pixel-crafted look' }
  ];

  constructor(
    private imageStudioService: ImageStudioService,
    private cdr: ChangeDetectorRef
  ) {}

  get promptLength(): number {
    return this.prompt.length;
  }

  get selectedStyleLabel(): string {
    return this.styleOptions.find(option => option.value === this.selectedStyle)?.label || 'Anime';
  }

  useExample(example: string): void {
    this.prompt = example;
    this.errorMessage = '';
    this.noticeMessage = 'Prompt added. Make it your own before generating.';
    this.cdr.markForCheck();
  }

  generateImage(): void {
    const cleanPrompt = this.prompt.trim();
    if (!cleanPrompt) {
      this.errorMessage = 'Write a prompt describing the image you want to create.';
      this.noticeMessage = '';
      this.cdr.markForCheck();
      return;
    }

    if (cleanPrompt.length > 1500) {
      this.errorMessage = 'Keep your prompt under 1,500 characters.';
      this.cdr.markForCheck();
      return;
    }

    if (this.isGenerating) {
      return;
    }

    this.isGenerating = true;
    this.errorMessage = '';
    this.noticeMessage = '';
    this.cdr.markForCheck();

    const request: GenerateImageRequest = {
      prompt: cleanPrompt,
      style: this.selectedStyle,
      aspectRatio: this.selectedAspectRatio,
      quality: this.selectedQuality
    };

    this.imageStudioService.generateImage(request)
      .pipe(finalize(() => {
        this.isGenerating = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: response => {
          if (!response?.imageBase64 || !response.mimeType) {
            this.errorMessage = 'The image service returned an empty image. Please try again.';
            this.cdr.markForCheck();
            return;
          }

          const dataUrl = `data:${response.mimeType};base64,${response.imageBase64}`;
          const artwork: ArtworkItem = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            prompt: cleanPrompt,
            style: this.selectedStyle,
            aspectRatio: this.selectedAspectRatio,
            dataUrl,
            createdAt: new Date(),
            fileName: this.createFileName(cleanPrompt)
          };

          this.currentArtwork = artwork;
          this.recentArtworks = [artwork, ...this.recentArtworks].slice(0, 4);
          this.noticeMessage = 'Your artwork is ready. Open it or download the full-size image.';
          this.cdr.markForCheck();
        },
        error: error => {
          console.error('Image generation failed:', error);
          const serverMessage = error?.error?.message;
          this.errorMessage = typeof serverMessage === 'string'
            ? serverMessage
            : 'Could not generate the image. Check your image API configuration and try again.';
          this.cdr.markForCheck();
        }
      });
  }

  selectArtwork(artwork: ArtworkItem): void {
    this.currentArtwork = artwork;
    this.noticeMessage = 'Previous artwork selected.';
    this.errorMessage = '';
  }

  downloadArtwork(artwork: ArtworkItem | null = this.currentArtwork): void {
    if (!artwork || typeof document === 'undefined') {
      return;
    }

    const anchor = document.createElement('a');
    anchor.href = artwork.dataUrl;
    anchor.download = `${artwork.fileName}.jpg`;
    anchor.click();
  }

  openFullSize(artwork: ArtworkItem | null = this.currentArtwork): void {
    if (!artwork || typeof window === 'undefined') {
      return;
    }

    const imageWindow = window.open();
    if (!imageWindow) {
      this.noticeMessage = 'Your browser blocked the preview window. Use Download image instead.';
      this.cdr.markForCheck();
      return;
    }

    imageWindow.document.write(`<!doctype html><html><head><title>ECHOVERSE NOVA artwork</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#171526;display:grid;place-items:center;min-height:100vh"><img src="${artwork.dataUrl}" alt="Generated artwork" style="max-width:100%;max-height:100vh;object-fit:contain"></body></html>`);
    imageWindow.document.close();
  }

  goBack(): void {
    this.backToWorkspaces.emit();
  }

  private createFileName(value: string): string {
    const slug = value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 42);

    return `ai-art-${slug || 'creation'}-${Date.now()}`;
  }
}
