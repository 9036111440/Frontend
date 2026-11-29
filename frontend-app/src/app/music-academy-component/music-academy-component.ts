import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  OnDestroy,
  Output
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  MusicAcademyService,
  MusicInstrument,
  MusicLesson,
  SingingFeedback
} from '../services/music-academy.service';

interface PianoKey {
  midi: number;
  note: string;
  label: string;
  frequency: number;
  leftPercent: number;
}

interface PianoExercise {
  id: string;
  title: string;
  description: string;
  notes: number[];
}

interface SwaraNote {
  swara: string;
  note: string;
  midi: number;
  frequency: number;
}

type MusicView = 'home' | 'piano' | 'singing';

@Component({
  selector: 'app-music-academy',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './music-academy-component.html',
  styleUrl: './music-academy-component.scss'
})
export class MusicAcademyComponent implements OnDestroy {
  @Output() backToWorkspaces = new EventEmitter<void>();

  view: MusicView = 'home';
  aiLesson: MusicLesson | null = null;
  lessonLoadingInstrument: MusicInstrument | null = null;
  lessonError = '';
  private lessonRequestSequence = 0;
  private componentDestroyed = false;
  lessonLevel = 'beginner';

  private pianoAudioContext: AudioContext | null = null;
  activePianoMidi: number | null = null;
  pianoStatus = 'Choose a key to hear its note.';
  pianoExerciseIndex = 0;
  pianoPracticeActive = false;
  pianoPracticeIndex = 0;
  pianoPracticeCorrect = 0;
  pianoPracticeMessage = '';

  readonly pianoExercises: PianoExercise[] = [
    {
      id: 'scale',
      title: 'Meet the white keys',
      description: 'Walk up and down the C major scale, one note at a time.',
      notes: [60, 62, 64, 65, 67, 69, 71, 72]
    },
    {
      id: 'steps',
      title: 'Little steps',
      description: 'Practise a short original melody using nearby notes.',
      notes: [60, 62, 64, 62, 60, 64, 67, 64]
    },
    {
      id: 'triad',
      title: 'Build a C chord',
      description: 'Hear the three notes that make a simple C major chord.',
      notes: [60, 64, 67]
    }
  ];

  readonly pianoWhiteKeys: PianoKey[];
  readonly pianoBlackKeys: PianoKey[];

  readonly tonicOptions = [
    { label: 'C', midi: 60 },
    { label: 'D', midi: 62 },
    { label: 'E', midi: 64 },
    { label: 'F', midi: 65 },
    { label: 'G', midi: 67 },
    { label: 'A', midi: 69 },
    { label: 'B', midi: 71 }
  ];
  selectedTonic = 'C';
  selectedOctave: 3 | 4 | 5 = 4;
  selectedSwaraIndex = 0;
  readonly swaraNames = ['Sa', 'Re', 'Ga', 'Ma', 'Pa', 'Dha', 'Ni', "Sa’"];
  readonly swaraSemitones = [0, 2, 4, 5, 7, 9, 11, 12];
  readonly noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

  isListening = false;
  isGettingFeedback = false;
  singingError = '';
  singingFeedback: SingingFeedback | null = null;
  detectedFrequency: number | null = null;
  detectedNote = '—';
  centsOff: number | null = null;
  pitchMatched = false;
  pitchSamples = 0;
  matchedSamples = 0;
  private totalAbsoluteCents = 0;
  private sampleCountForAverage = 0;
  private singingAudioContext: AudioContext | null = null;
  private microphoneStream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private microphoneFrame = 0;
  private lastPitchSampleAt = 0;

  constructor(
    private musicService: MusicAcademyService,
    private cdr: ChangeDetectorRef
  ) {
    const keys = this.createPianoKeys();
    this.pianoWhiteKeys = keys.filter(key => !key.note.includes('♯'));
    this.pianoBlackKeys = keys.filter(key => key.note.includes('♯'));
  }

  get activeExercise(): PianoExercise {
    return this.pianoExercises[this.pianoExerciseIndex];
  }

  get nextPracticeMidi(): number | null {
    return this.activeExercise.notes[this.pianoPracticeIndex] ?? null;
  }

  get nextPracticeNoteName(): string {
    return this.nextPracticeMidi === null ? 'Ready when you are' : this.noteNameFromMidi(this.nextPracticeMidi);
  }

  get swaraNotes(): SwaraNote[] {
    const tonic = this.tonicOptions.find(option => option.label === this.selectedTonic) || this.tonicOptions[0];
    return this.swaraNames.map((swara, index) => {
      const midi = tonic.midi + ((this.selectedOctave - 4) * 12) + this.swaraSemitones[index];
      return { swara, midi, note: this.noteNameFromMidi(midi), frequency: this.frequencyFromMidi(midi) };
    });
  }

  get pianoPracticePercent(): number {
    return this.activeExercise.notes.length
      ? Math.round((this.pianoPracticeIndex / this.activeExercise.notes.length) * 100)
      : 0;
  }

  get currentSwara(): SwaraNote {
    const tonic = this.tonicOptions.find(option => option.label === this.selectedTonic) || this.tonicOptions[0];
    const midi = tonic.midi + ((this.selectedOctave - 4) * 12) + this.swaraSemitones[this.selectedSwaraIndex];
    return {
      swara: this.swaraNames[this.selectedSwaraIndex],
      note: this.noteNameFromMidi(midi),
      midi,
      frequency: this.frequencyFromMidi(midi)
    };
  }

  get pitchMeterPosition(): number {
    return this.centsOff === null ? 50 : Math.max(0, Math.min(100, 50 + (this.centsOff / 2)));
  }

  get singingAccuracy(): number {
    return this.pitchSamples ? Math.round((this.matchedSamples / this.pitchSamples) * 100) : 0;
  }

  openPiano(): void {
    this.invalidateLessonRequest();
    this.stopSingingResources();
    this.view = 'piano';
    this.aiLesson = null;
    this.lessonError = '';
    this.resetPianoPractice();
  }

  openSinging(): void {
    this.invalidateLessonRequest();
    this.stopSingingResources();
    this.view = 'singing';
    this.aiLesson = null;
    this.lessonError = '';
    this.singingFeedback = null;
    this.resetSingingStats();
  }

  goHome(): void {
    this.invalidateLessonRequest();
    this.stopSingingResources();
    this.view = 'home';
    this.aiLesson = null;
    this.lessonError = '';
  }

  private invalidateLessonRequest(): void {
    // Ignore any late response from a lesson request started on another screen.
    this.lessonRequestSequence += 1;
    this.lessonLoadingInstrument = null;
  }

  private refreshView(): void {
    // Explicitly schedule a render after the HTTP callback. This also works
    // when the host application uses OnPush or zoneless change detection.
    if (!this.componentDestroyed) {
      this.cdr.markForCheck();
      this.cdr.detectChanges();
    }
  }

  requestAiLesson(instrument: MusicInstrument): void {
    if (this.lessonLoadingInstrument !== null) return;

    const goal = instrument === 'piano'
      ? 'Teach a beginner to identify piano keys, play a C major scale and practise simple original note patterns.'
      : 'Teach beginner vocal practice for the basic shuddha swaras Sa Re Ga Ma Pa Dha Ni Sa, using a comfortable tonic and gentle pitch matching.';

    const requestId = ++this.lessonRequestSequence;
    this.lessonLoadingInstrument = instrument;
    this.lessonError = '';
    this.aiLesson = null;
    this.refreshView();

    this.musicService.generateLesson(instrument, this.lessonLevel, goal).pipe(
      // Always clear the loading state on success, error or completion.
      finalize(() => {
        if (requestId === this.lessonRequestSequence) {
          this.lessonLoadingInstrument = null;
          this.refreshView();
        }
      })
    ).subscribe({
      next: lesson => {
        if (requestId !== this.lessonRequestSequence) return;

        if (!lesson || typeof lesson.title !== 'string' || !Array.isArray(lesson.steps) || lesson.steps.length === 0) {
          this.lessonError = 'The Echoverse Nova returned an incomplete lesson. Please try again.';
          this.refreshView();
          return;
        }

        this.aiLesson = lesson;
        this.lessonError = '';
        this.refreshView();
      },
      error: error => {
        if (requestId !== this.lessonRequestSequence) return;
        console.error('Music lesson request failed:', error);
        this.lessonError = error?.error?.message || 'The Echoverse Nova music tutor is unavailable right now. Please check the backend and try again.';
        this.refreshView();
      }
    });
  }

  selectPianoExercise(index: number): void {
    if (index < 0 || index >= this.pianoExercises.length) return;
    this.pianoExerciseIndex = index;
    this.resetPianoPractice();
  }

  resetPianoPractice(): void {
    this.pianoPracticeActive = false;
    this.pianoPracticeIndex = 0;
    this.pianoPracticeCorrect = 0;
    this.pianoPracticeMessage = '';
  }

  startPianoPractice(): void {
    this.pianoPracticeActive = true;
    this.pianoPracticeIndex = 0;
    this.pianoPracticeCorrect = 0;
    this.pianoPracticeMessage = `Play ${this.noteNameFromMidi(this.activeExercise.notes[0])} to begin.`;
  }

  onPianoKeyClick(key: PianoKey): void {
    this.playMidi(key.midi);
    if (!this.pianoPracticeActive) {
      this.pianoStatus = `You played ${key.note}. Nice work!`;
      return;
    }

    const expected = this.nextPracticeMidi;
    if (expected === null) return;

    if (key.midi === expected) {
      this.pianoPracticeCorrect += 1;
      this.pianoPracticeIndex += 1;
      if (this.pianoPracticeIndex >= this.activeExercise.notes.length) {
        this.pianoPracticeActive = false;
        this.pianoPracticeMessage = `Practice complete! ${this.pianoPracticeCorrect}/${this.activeExercise.notes.length} notes matched.`;
      } else {
        this.pianoPracticeMessage = `Correct! Next, play ${this.noteNameFromMidi(this.nextPracticeMidi ?? expected)}.`;
      }
    } else {
      this.pianoPracticeMessage = `Try again: listen for ${this.noteNameFromMidi(expected)}.`;
    }
  }

  async playPianoSequence(): Promise<void> {
    const notes = this.activeExercise.notes;
    for (let index = 0; index < notes.length; index += 1) {
      if (this.view !== 'piano') return;
      this.playMidi(notes[index], 420);
      await new Promise(resolve => setTimeout(resolve, 510));
    }
  }

  playCurrentReference(): void {
    this.playFrequency(this.currentSwara.frequency, 850);
  }

  selectSwara(index: number): void {
    if (index < 0 || index >= this.swaraNames.length) return;
    this.selectedSwaraIndex = index;
    this.resetSingingStats();
    this.detectedFrequency = null;
    this.detectedNote = '—';
    this.centsOff = null;
    this.pitchMatched = false;
  }

  nextSwara(): void {
    this.selectedSwaraIndex = (this.selectedSwaraIndex + 1) % this.swaraNames.length;
    this.resetSingingStats();
    this.detectedFrequency = null;
    this.detectedNote = '—';
    this.centsOff = null;
    this.pitchMatched = false;
  }

  async toggleSingingPractice(): Promise<void> {
    if (this.isListening) {
      this.stopSingingPractice();
      return;
    }

    this.singingError = '';
    this.singingFeedback = null;
    this.resetSingingStats();

    if (!navigator.mediaDevices?.getUserMedia) {
      this.singingError = 'Microphone input is not available in this browser. Use a current browser on localhost or HTTPS.';
      return;
    }

    try {
      this.microphoneStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      this.singingAudioContext = new AudioContext();
      await this.singingAudioContext.resume();
      this.analyser = this.singingAudioContext.createAnalyser();
      this.analyser.fftSize = 4096;
      this.analyser.smoothingTimeConstant = 0.15;
      const source = this.singingAudioContext.createMediaStreamSource(this.microphoneStream);
      source.connect(this.analyser);
      this.isListening = true;
      this.lastPitchSampleAt = 0;
      this.microphoneFrame = requestAnimationFrame(this.readMicrophonePitch);
    } catch (error) {
      console.error('Music practice microphone error:', error);
      this.singingError = 'Could not access your microphone. Allow microphone permission and try again.';
      this.stopSingingResources();
    }
  }

  private readonly readMicrophonePitch = (time: number): void => {
    if (!this.isListening || !this.analyser || !this.singingAudioContext) return;
    if (time - this.lastPitchSampleAt >= 110) {
      this.lastPitchSampleAt = time;
      const buffer = new Float32Array(this.analyser.fftSize);
      this.analyser.getFloatTimeDomainData(buffer);
      const frequency = this.detectPitch(buffer, this.singingAudioContext.sampleRate);
      if (frequency > 65 && frequency < 1000) {
        const target = this.currentSwara.frequency;
        const cents = 1200 * Math.log2(frequency / target);
        this.detectedFrequency = frequency;
        this.detectedNote = this.noteNameFromFrequency(frequency);
        this.centsOff = Math.round(cents);
        this.pitchMatched = Math.abs(cents) <= 50;
        this.pitchSamples += 1;
        this.sampleCountForAverage += 1;
        this.totalAbsoluteCents += Math.abs(cents);
        if (Math.abs(cents) <= 50) this.matchedSamples += 1;
      }
    }
    this.microphoneFrame = requestAnimationFrame(this.readMicrophonePitch);
  };

  stopSingingPractice(): void {
    const hadSamples = this.pitchSamples > 0;
    this.stopSingingResources();
    if (!hadSamples) {
      this.singingError = 'I could not detect a clear note yet. Try singing a little closer to the microphone and practise again.';
      return;
    }

    this.isGettingFeedback = true;
    this.singingError = '';
    this.musicService.getSingingFeedback({
      tonic: this.selectedTonic,
      targetSwara: this.currentSwara.swara,
      samples: this.pitchSamples,
      matchedSamples: this.matchedSamples,
      accuracyPercent: this.singingAccuracy,
      averageCentsOff: Math.round(this.totalAbsoluteCents / Math.max(1, this.sampleCountForAverage))
    }).subscribe({
      next: feedback => {
        this.singingFeedback = feedback;
        this.isGettingFeedback = false;
      },
      error: error => {
        this.singingError = error?.error?.message || 'Could not get Echoverse Nova feedback. Your local pitch tracking is still available.';
        this.isGettingFeedback = false;
      }
    });
  }

  resetSingingStats(): void {
    this.pitchSamples = 0;
    this.matchedSamples = 0;
    this.totalAbsoluteCents = 0;
    this.sampleCountForAverage = 0;
    this.detectedFrequency = null;
    this.detectedNote = '—';
    this.centsOff = null;
    this.pitchMatched = false;
  }

  private stopSingingResources(): void {
    this.isListening = false;
    if (this.microphoneFrame) cancelAnimationFrame(this.microphoneFrame);
    this.microphoneFrame = 0;
    this.microphoneStream?.getTracks().forEach(track => track.stop());
    this.microphoneStream = null;
    this.analyser = null;
    if (this.singingAudioContext && this.singingAudioContext.state !== 'closed') {
      void this.singingAudioContext.close();
    }
    this.singingAudioContext = null;
  }

  private detectPitch(buffer: Float32Array, sampleRate: number): number {
    let rms = 0;
    for (let i = 0; i < buffer.length; i += 1) rms += buffer[i] * buffer[i];
    rms = Math.sqrt(rms / buffer.length);
    if (rms < 0.012) return -1;

    const minFrequency = 75;
    const maxFrequency = 850;
    const minLag = Math.floor(sampleRate / maxFrequency);
    const maxLag = Math.min(Math.floor(sampleRate / minFrequency), buffer.length - 1);
    let bestLag = -1;
    let bestCorrelation = 0;

    for (let lag = minLag; lag <= maxLag; lag += 1) {
      let correlation = 0;
      const limit = buffer.length - lag;
      for (let i = 0; i < limit; i += 1) correlation += buffer[i] * buffer[i + lag];
      if (correlation > bestCorrelation) {
        bestCorrelation = correlation;
        bestLag = lag;
      }
    }

    if (bestLag < 0 || bestCorrelation < 0.01) return -1;
    let refinedLag = bestLag;
    if (bestLag > minLag && bestLag < maxLag) {
      const left = this.autocorrelation(buffer, bestLag - 1);
      const center = this.autocorrelation(buffer, bestLag);
      const right = this.autocorrelation(buffer, bestLag + 1);
      const denominator = 2 * (2 * center - left - right);
      if (denominator !== 0) refinedLag += (right - left) / denominator;
    }
    return sampleRate / refinedLag;
  }

  private autocorrelation(buffer: Float32Array, lag: number): number {
    let sum = 0;
    for (let i = 0; i < buffer.length - lag; i += 1) sum += buffer[i] * buffer[i + lag];
    return sum;
  }

  private playMidi(midi: number, durationMs = 580): void {
    this.activePianoMidi = midi;
    this.playFrequency(this.frequencyFromMidi(midi), durationMs);
    setTimeout(() => {
      if (this.activePianoMidi === midi) this.activePianoMidi = null;
    }, durationMs);
  }

  private playFrequency(frequency: number, durationMs: number): void {
    try {
      this.pianoAudioContext ||= new AudioContext();
      const context = this.pianoAudioContext;
      if (context.state === 'suspended') void context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime;
      const end = start + durationMs / 1000;
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(end + 0.03);
    } catch (error) {
      console.error('Could not play piano note:', error);
      this.lessonError = 'Audio playback is unavailable in this browser.';
    }
  }

  private createPianoKeys(): PianoKey[] {
    const keys: PianoKey[] = [];
    let whiteIndex = 0;
    for (let midi = 60; midi <= 83; midi += 1) {
      const note = this.noteNames[midi % 12];
      const isBlack = note.includes('♯');
      const key: PianoKey = {
        midi,
        note: this.noteNameFromMidi(midi),
        label: this.noteNameFromMidi(midi),
        frequency: this.frequencyFromMidi(midi),
        leftPercent: isBlack ? (whiteIndex * 100) / 14 : 0
      };
      keys.push(key);
      if (!isBlack) whiteIndex += 1;
    }
    return keys;
  }

  private frequencyFromMidi(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private noteNameFromMidi(midi: number): string {
    const octave = Math.floor(midi / 12) - 1;
    return `${this.noteNames[midi % 12]}${octave}`;
  }

  private noteNameFromFrequency(frequency: number): string {
    const midi = Math.round(69 + 12 * Math.log2(frequency / 440));
    return this.noteNameFromMidi(midi);
  }

  ngOnDestroy(): void {
    this.componentDestroyed = true;
    this.invalidateLessonRequest();
    this.stopSingingResources();
    if (this.pianoAudioContext && this.pianoAudioContext.state !== 'closed') {
      void this.pianoAudioContext.close();
    }
  }
}
