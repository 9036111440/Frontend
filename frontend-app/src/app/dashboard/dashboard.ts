import {
  Component,
  ChangeDetectorRef,
  ElementRef,
  OnInit,
  OnDestroy,
  ViewChild
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  FormsModule
} from '@angular/forms';

import {
  Chatservice
} from '../services/chatservice';

import {
  GroupChatService
} from '../services/group-chat.service';

import {
  VoiceService
} from '../services/voice.service';

import { WellnessService } from '../services/wellness.service';
import type { WellnessPlan, WellnessRequest } from '../services/wellness.service';
import { CareerWorkspace } from '../career-workspace/career-workspace';
import { MusicAcademyComponent } from '../music-academy-component/music-academy-component';
import { LanguageAcademyComponent } from '../language-academy-component/language-academy-component';
import { ImageStudioComponent } from '../image-studio-component/image-studio-component';

import {
  NzButtonModule
} from 'ng-zorro-antd/button';

import {
  NzInputModule
} from 'ng-zorro-antd/input';

import {
  NzIconModule
} from 'ng-zorro-antd/icon';

import {
  finalize
} from 'rxjs';

import {
  Router
} from '@angular/router';

import {
  Auth
} from '../services/auth';


// =====================================================
// CHAT MESSAGE
// =====================================================

interface ChatMessage {

  _id?: string;

  id?: string;

  role:
    'user' |
    'assistant';

  content: string;

  senderId?: string;

  senderName?: string;

  attachment?: any;

  feedback?:
    'up' |
    'down' |
    null;

}


// =====================================================
// CONVERSATION
// =====================================================

interface Conversation {

  id: string;

  title: string;

  updatedAt: string;

  messageCount: number;

  isGroup?: boolean;

}


// =====================================================
// USER
// =====================================================

interface User {

  id: string;

  firstName: string;

  lastName: string;

  email: string;

  plan:
    'demo' |
    'pro';

  role:
    'user' |
    'admin';

}


// =====================================================
// GROUP MEMBER
// =====================================================

interface GroupMember {

  userId:
    string |
    {
      _id: string;
      firstName?: string;
      lastName?: string;
      email?: string;
    };

  role:
    'owner' |
    'member';

  joinedAt?: string;

}


// =====================================================
// GROUP INFO
// =====================================================

interface GroupInfo {

  _id: string;

  title: string;

  isGroup: boolean;

  userId: string;

  participants: GroupMember[];

}


// =====================================================
// STUDY TODO
// =====================================================

interface StudyTodo {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

type WorkspaceMode = 'home' | 'chat' | 'study' | 'music' | 'wellness' | 'career' | 'language' | 'image-studio';
type StudyTool = 'todo' | 'pomodoro' | 'mock-test' | 'explain' | 'code-editor';
type StudyPdfAction = 'mock-test' | 'explain';
type WellnessActivity = 'meditation' | 'workout';
type WellnessDuration = 15 | 30 | 45;


// =====================================================
// DASHBOARD
// =====================================================

@Component({

  selector:
    'app-dashboard',

  standalone:
    true,

  imports: [

    CommonModule,

    FormsModule,

    NzButtonModule,

    NzInputModule,

    NzIconModule,

    CareerWorkspace,
    MusicAcademyComponent,
    LanguageAcademyComponent,
    ImageStudioComponent

  ],

  templateUrl:
    './dashboard.html',

  styleUrl:
    './dashboard.scss'

})


export class Dashboard
  implements OnInit, OnDestroy {


  // ===================================================
  // RESPONSIVE SIDEBAR
  // ===================================================

  isSidebarOpen = false;

  toggleSidebar(): void {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  closeSidebar(): void {
    this.isSidebarOpen = false;
  }


  // ===================================================
  // WORKSPACE MODE
  // ===================================================

  workspaceMode: WorkspaceMode = 'home';

  activeStudyTool: StudyTool | null = null;

  newTodoTitle = '';

  studyTodos: StudyTodo[] = [];

  studyToolNotice = '';

  pendingStudyPdfAction: StudyPdfAction = 'mock-test';

  // ===================================================
  // WELLNESS STUDIO
  // ===================================================

  showMoreWorkspaces = false;
  activeWellnessTool: WellnessActivity | null = null;
  wellnessDurations: WellnessDuration[] = [15, 30, 45];
  wellnessDuration: WellnessDuration = 15;
  wellnessFocus = 'stress reset';
  wellnessFitnessLevel: 'beginner' | 'intermediate' = 'beginner';
  wellnessLoading = false;
  wellnessError = '';
  wellnessPlan: WellnessPlan | null = null;
  wellnessSessionStarted = false;
  wellnessSessionComplete = false;
  wellnessIsRunning = false;
  wellnessCurrentStepIndex = 0;
  wellnessSecondsRemaining = 0;
  wellnessNarrationEnabled = false;
  wellnessTodaySessions = 0;
  wellnessTodayMinutes = 0;
  private wellnessTimer: ReturnType<typeof setInterval> | null = null;

  // ===================================================
  // ANIMATED STUDY TEACHER
  // ===================================================

  studyTeacherTips = [
    'Welcome to class! Small steps every day lead to big progress.',
    'Try to understand the idea first. Memorising becomes easier after that.',
    'Take a short break, stretch, and come back with a fresh mind.',
    'Practice is how you turn what you learn into something you remember.',
    'Ask questions whenever something feels unclear. Curiosity is a strength.'
  ];

  studyTeacherTipIndex = 0;

  get currentStudyTeacherTip(): string {
    return this.studyTeacherTips[
      this.studyTeacherTipIndex % this.studyTeacherTips.length
    ];
  }

  nextStudyTeacherTip(): void {
    this.studyTeacherTipIndex =
      (this.studyTeacherTipIndex + 1) % this.studyTeacherTips.length;
  }

  startTeacherLesson(): void {
    this.openStudyTool('explain');
  }


  // ===================================================
  // JAVASCRIPT CODE PLAYGROUND
  // ===================================================

  codeEditorCode = `// Welcome to your Study Code Lab!
function greet(name) {
  return \`Hello, \${name}! Keep learning.\`;
}

console.log(greet('Student'));

const marks = [85, 92, 78];
const average = marks.reduce((total, mark) => total + mark, 0) / marks.length;

console.log('Average marks:', average);`;

  codeEditorOutput = 'Run your JavaScript to see the console output here.';

  codeEditorStatus: 'idle' | 'running' | 'success' | 'error' = 'idle';

  private codeEditorRunToken = 0;



  // ===================================================
  // POMODORO TIMER
  // ===================================================

  pomodoroMode: 'focus' | 'break' = 'focus';

  pomodoroSecondsRemaining = 25 * 60;

  pomodoroIsRunning = false;

  pomodoroCompletedSessions = 0;

  pomodoroMessage = 'Ready for a focused study session?';

  private pomodoroInterval: ReturnType<typeof setInterval> | null = null;


  // ===================================================
  // MESSAGE INPUT
  // ===================================================

  message = '';


  // ===================================================
  // SELECTED FILE
  // ===================================================

  selectedFile:
    File |
    null = null;


  // ===================================================
  // LOADING
  // ===================================================

  isLoading =
    false;


  // ===================================================
  // EMAIL PDF
  // ===================================================

  isEmailingPdf =
    false;


  // ===================================================
  // REGENERATE
  // ===================================================

  regeneratingMessageIndex:
    number |
    null = null;


  // ===================================================
  // FEEDBACK
  // ===================================================

  feedbackLoading:
    number |
    null = null;


  // ===================================================
  // CURRENT CONVERSATION
  // ===================================================

  conversationId:
    string |
    undefined;


    isGroupChat =
  false;


  // ===================================================
// GROUP MODAL
// ===================================================

showCreateGroupModal =
  false;

showGroupInfoModal =
  false;


// ===================================================
// GROUP FORM
// ===================================================

newGroupTitle =
  '';

isCreatingGroup =
  false;


// ===================================================
// CURRENT GROUP
// ===================================================

currentGroup:
  GroupInfo |
  null = null;

groupMembers:
  GroupMember[] = [];


// ===================================================
// INVITE
// ===================================================

inviteLink =
  '';

isCreatingInvite =
  false;

inviteCopied =
  false;


// ===================================================
// MEMBER LOADING
// ===================================================

isLoadingMembers =
  false;


  // ===================================================
  // CONVERSATIONS
  // ===================================================

  conversations:
    Conversation[] = [];


  // ===================================================
  // SEARCH
  // ===================================================

  conversationSearch =
    '';


  // ===================================================
  // MESSAGES
  // ===================================================

  messages:
    ChatMessage[] = [];


  // ===================================================
  // CHAT MESSAGE SCROLL CONTAINER
  // ===================================================

  @ViewChild('messagesContainer')
  private messagesContainer?: ElementRef<HTMLElement>;

  @ViewChild('codePreviewFrame')
  private codePreviewFrame?: ElementRef<HTMLIFrameElement>;

  private readonly codeEditorMessageHandler = (event: MessageEvent): void => {
    const frame = this.codePreviewFrame?.nativeElement;
    const data = event.data;

    // Accept messages only from this sandboxed code-runner iframe.
    if (
      !frame ||
      event.source !== frame.contentWindow ||
      data?.type !== 'study-code-output' ||
      data?.token !== this.codeEditorRunToken
    ) {
      return;
    }

    this.codeEditorStatus = data.error ? 'error' : 'success';

    if (data.error) {
      this.codeEditorOutput = String(data.error);
    } else {
      const lines = Array.isArray(data.lines) ? data.lines : [];
      this.codeEditorOutput = lines.length
        ? lines.join('\n')
        : 'Code executed successfully. No console output.';
    }

    this.cdr.markForCheck();
  };


  // ===================================================
  // USER
  // ===================================================

  user:
    User |
    null = null;


  // ===================================================
  // PROFILE MENU
  // ===================================================

  showUserMenu =
    false;


  // ===================================================
  // TEMPORARY TEST GROUP
  // ===================================================


  // ===================================================
// VOICE CHAT STATE
// ===================================================

isRecording = false;

isTranscribingVoice = false;

isSpeaking = false;

voiceErrorMessage = '';

voiceLanguage: string | null = null;


// ===================================================
// BROWSER AUDIO RECORDING
// ===================================================

private mediaRecorder: MediaRecorder | null = null;

private mediaStream: MediaStream | null = null;

private recordedChunks: BlobPart[] = [];


// ===================================================
// SPEAK ONLY THE RESPONSE TO A VOICE QUESTION
// ===================================================

private speakNextVoiceReply = false;


// ===================================================
// AUDIO PLAYBACK
// ===================================================

private activeAudio: HTMLAudioElement | null = null;

private activeAudioUrl: string | null = null;

  // ===================================================
  // CONSTRUCTOR
  // ===================================================

  constructor(

    private chatService:
      Chatservice,

    private cdr:
      ChangeDetectorRef,

    private authService:
      Auth,

    private router:
      Router,

    private groupChatService:
      GroupChatService,

    private voiceService: VoiceService,

    private wellnessService: WellnessService

  ) {}


  // ===================================================
  // INIT
  // ===================================================

  ngOnInit(): void {

    this.loadUser();

    this.loadStudyTodos();

    this.loadWellnessStats();

    this.loadConversations();

    if (typeof window !== 'undefined') {
      window.addEventListener(
        'message',
        this.codeEditorMessageHandler
      );
    }


    // =================================================
    // GROUP EVENTS
    // =================================================

this.groupChatService.onGroupJoined(
  (data) => {

    console.log(
      '✅ Successfully joined group:',
      data.conversationId
    );

  }
);


    // =================================================
    // GROUP MESSAGE
    // =================================================

this.groupChatService.onGroupMessage(
  (data) => {

    console.log(
      '👤 GROUP MESSAGE RECEIVED:',
      data.message
    );


    // Ignore messages from another group
    if (
      this.conversationId !==
      data.conversationId
    ) {

      return;

    }


    this.messages.push({

      _id:
        data.message._id,

      role:
        data.message.role,

      content:
        data.message.content,

      senderId:
        data.message.senderId,

      senderName:
        data.message.senderName,

      attachment:
        data.message.attachment,

      feedback:
        null

    });


    this.cdr.markForCheck();
    this.scrollMessagesToBottom();

  }
);


    // =================================================
    // GROUP ECHOVERSE NOVA RESPONSE
    // =================================================

this.groupChatService.onGroupAiResponse(
  (data) => {

    console.log(
      '🤖 GROUP ECHOVERSE NOVA RESPONSE RECEIVED:',
      data.message
    );


    // Ignore another group
    if (
      this.conversationId !==
      data.conversationId
    ) {

      return;

    }


    this.messages.push({

      _id:
        data.message._id,

      role:
        'assistant',

      content:
        data.message.content,

      feedback:
        null

    });

    this.scrollMessagesToBottom();

    // Speak the group ECHOVERSE NOVA response only when this user
    // initiated the voice question.
    if (this.speakNextVoiceReply) {

      this.speakNextVoiceReply = false;

      if (data.message.content?.trim()) {

        console.log('🔊 Speaking group ECHOVERSE NOVA reply...');

        this.playAssistantAudio(
          data.message.content
        );

      }

    }


    this.isLoading =
      false;


    this.cdr.markForCheck();


    // Refresh sidebar counts
    this.loadConversations();

  }
);


    // =================================================
    // GROUP ERROR
    // =================================================

    this.groupChatService.onGroupError(
      (data) => {

        console.error(
          '❌ GROUP SOCKET ERROR:',
          data.message
        );


        // Clear pending voice state if a group request fails.
        this.speakNextVoiceReply = false;
        this.isLoading = false;

        this.cdr.markForCheck();

      }
    );


    // =================================================
    // WAIT FOR SOCKET CONNECTION
    // =================================================

    this.groupChatService.onConnect(
      () => {

        console.log(
          '✅ Angular socket connected'
        );


        // ---------------------------------------------
        // TEMPORARY GROUP TEST
        // ---------------------------------------------


      }
    );


    // =================================================
    // CONNECT SOCKET
    // =================================================

    this.groupChatService.connect();

  }


  // ===================================================
  // DESTROY
  // ===================================================

  ngOnDestroy(): void {

    this.clearPomodoroInterval();
    this.clearWellnessTimer();
    this.stopWellnessNarration();

    this.codeEditorRunToken += 1;

    if (typeof window !== 'undefined') {
      window.removeEventListener(
        'message',
        this.codeEditorMessageHandler
      );
    }

    this.groupChatService.disconnect();
    // Stop recording safely when leaving the dashboard.
if (this.mediaRecorder) {

  this.mediaRecorder.onstop = null;
  this.mediaRecorder.onerror = null;

  if (this.mediaRecorder.state !== 'inactive') {
    this.mediaRecorder.stop();
  }

  this.mediaRecorder = null;

}

this.mediaStream
  ?.getTracks()
  .forEach(track => track.stop());

this.mediaStream = null;

this.stopAssistantAudio();

  }


  
/**
 * Start recording when the microphone button is clicked.
 * Click it again to stop and submit the recording.
 */
async toggleVoiceRecording(): Promise<void> {

  if (this.isRecording) {
    this.stopVoiceRecording();
    return;
  }

  if (
    this.isLoading ||
    this.isTranscribingVoice
  ) {
    return;
  }

  if (
    !navigator.mediaDevices?.getUserMedia ||
    typeof MediaRecorder === 'undefined'
  ) {
    this.voiceErrorMessage =
      'Voice recording is not supported in this browser.';

    this.cdr.markForCheck();
    return;
  }

  this.voiceErrorMessage = '';

  try {

    this.mediaStream =
      await navigator.mediaDevices.getUserMedia({
        audio: true
      });

    this.recordedChunks = [];

    const preferredMimeTypes = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus'
    ];

    const supportedMimeType =
      preferredMimeTypes.find(
        type => MediaRecorder.isTypeSupported(type)
      );

    this.mediaRecorder =
      supportedMimeType
        ? new MediaRecorder(
            this.mediaStream,
            { mimeType: supportedMimeType }
          )
        : new MediaRecorder(this.mediaStream);

    const recorder = this.mediaRecorder;

    recorder.ondataavailable = (event: BlobEvent) => {

      if (event.data && event.data.size > 0) {
        this.recordedChunks.push(event.data);
      }

    };

    recorder.onstop = () => {

      const mimeType =
        recorder.mimeType || 'audio/webm';

      const audioBlob =
        new Blob(
          this.recordedChunks,
          { type: mimeType }
        );

      this.recordedChunks = [];

      this.mediaStream
        ?.getTracks()
        .forEach(track => track.stop());

      this.mediaStream = null;
      this.mediaRecorder = null;
      this.isRecording = false;

      const extension =
        mimeType.includes('mp4')
          ? 'm4a'
          : mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';

      this.cdr.markForCheck();

      if (!audioBlob.size) {

        this.voiceErrorMessage =
          'No audio was recorded. Please try again.';

        this.cdr.markForCheck();
        return;

      }

      this.transcribeAndSendVoiceAudio(
        audioBlob,
        `voice.${extension}`
      );

    };

    recorder.onerror = () => {

      this.voiceErrorMessage =
        'A recording error occurred. Please try again.';

      this.mediaStream
        ?.getTracks()
        .forEach(track => track.stop());

      this.mediaStream = null;
      this.mediaRecorder = null;
      this.isRecording = false;

      this.cdr.markForCheck();

    };

    recorder.start();

    this.isRecording = true;

    this.cdr.markForCheck();

  } catch (error) {

    console.error(
      'Microphone access failed:',
      error
    );

    this.voiceErrorMessage =
      'Microphone access was denied or is unavailable. Allow microphone access and try again.';

    this.mediaStream
      ?.getTracks()
      .forEach(track => track.stop());

    this.mediaStream = null;
    this.mediaRecorder = null;
    this.isRecording = false;

    this.cdr.markForCheck();

  }

}


/**
 * Stop the current recording.
 * The recorder's onstop handler uploads it.
 */
stopVoiceRecording(): void {

  if (
    this.mediaRecorder &&
    this.mediaRecorder.state !== 'inactive'
  ) {
    this.mediaRecorder.stop();
  }

}


/**
 * Send audio to Groq Whisper, then reuse the normal
 * personal/group sendMessage() logic.
 */
private transcribeAndSendVoiceAudio(
  audioBlob: Blob,
  filename: string
): void {

  this.isTranscribingVoice = true;
  this.voiceErrorMessage = '';

  this.cdr.markForCheck();

  this.voiceService
    .transcribeAudio(audioBlob, filename)
    .pipe(
      finalize(() => {

        this.isTranscribingVoice = false;

        this.cdr.markForCheck();

      })
    )
    .subscribe({

      next: response => {

        const transcript =
          response.transcript?.trim() || '';

        this.voiceLanguage =
          response.language || null;

        if (!transcript) {

          this.voiceErrorMessage =
            'No speech was recognized. Please try speaking again.';

          this.cdr.markForCheck();
          return;

        }

        console.log(
          '🎙️ Recognized speech:',
          transcript
        );

        // Use the same message field as typed chat.
        this.message = transcript;

        // Speak the ECHOVERSE NOVA reply to this voice request.
        this.speakNextVoiceReply = true;

        this.cdr.markForCheck();

        // Reuses normal chat persistence, plan checks,
        // Groq response generation and group routing.
        this.sendMessage();

      },

      error: error => {

        console.error(
          'Voice transcription failed:',
          error
        );

        this.voiceErrorMessage =
          error.error?.message ||
          'Unable to transcribe your recording. Please try again.';

        this.speakNextVoiceReply = false;

        this.cdr.markForCheck();

      }

    });

}


/**
 * Speak the reply to a voice-originated question.
 * Groq TTS is used for English; other languages use
 * the browser's installed speech synthesis voice.
 */
private playAssistantAudio(text: string): void {

  if (!text?.trim()) {
    return;
  }

  this.stopAssistantAudio();

  const language =
    (this.voiceLanguage || '').toLowerCase();

  if (
    language !== 'en' &&
    language !== 'english'
  ) {

    this.speakWithBrowser(text);
    return;

  }

  this.isSpeaking = true;

  this.cdr.markForCheck();

  this.voiceService
    .generateSpeech(text)
    .pipe(
      finalize(() => {
        this.cdr.markForCheck();
      })
    )
    .subscribe({

      next: response => {

        if (!response.audioChunks?.length) {

          this.speakWithBrowser(text);
          return;

        }

        if (response.truncated) {

          console.info(
            'Groq TTS spoke the first 1,200 characters of this reply.'
          );

        }

        this.playGroqAudioChunk(
          response.audioChunks,
          0,
          text
        );

      },

      error: error => {

        console.error(
          'Groq speech generation failed:',
          error
        );

        // Keep voice chat usable if TTS is unavailable.
        this.speakWithBrowser(text);

      }

    });

}


/**
 * Play Groq's WAV audio chunks one after another.
 */
private playGroqAudioChunk(
  chunks: string[],
  index: number,
  fallbackText: string
): void {

  if (index >= chunks.length) {

    this.isSpeaking = false;
    this.cdr.markForCheck();

    return;

  }

  try {

    const binary =
      atob(chunks[index]);

    const bytes =
      new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const blob =
      new Blob(
        [bytes],
        { type: 'audio/wav' }
      );

    const url =
      URL.createObjectURL(blob);

    const audio =
      new Audio(url);

    this.activeAudio = audio;
    this.activeAudioUrl = url;

    audio.onended = () => {

      URL.revokeObjectURL(url);

      this.activeAudio = null;
      this.activeAudioUrl = null;

      this.playGroqAudioChunk(
        chunks,
        index + 1,
        fallbackText
      );

    };

    audio.onerror = () => {

      this.revokeActiveAudioUrl();

      this.speakWithBrowser(fallbackText);

    };

    audio.play().catch(error => {

      console.warn(
        'Audio playback was blocked:',
        error
      );

      this.speakWithBrowser(fallbackText);

    });

  } catch (error) {

    console.error(
      'Failed to play audio:',
      error
    );

    this.speakWithBrowser(fallbackText);

  }

}


/**
 * Browser fallback for languages that do not have
 * a configured Groq TTS model.
 */
private speakWithBrowser(text: string): void {

  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) {

    this.isSpeaking = false;
    this.cdr.markForCheck();

    return;

  }

  window.speechSynthesis.cancel();

  const utterance =
    new SpeechSynthesisUtterance(text);

  const language =
    (this.voiceLanguage || '').toLowerCase();

  const languageMap: Record<string, string> = {
    english: 'en-IN',
    en: 'en-IN',
    tamil: 'ta-IN',
    ta: 'ta-IN',
    hindi: 'hi-IN',
    hi: 'hi-IN',
    telugu: 'te-IN',
    te: 'te-IN',
    kannada: 'kn-IN',
    kn: 'kn-IN',
    malayalam: 'ml-IN',
    ml: 'ml-IN',
    arabic: 'ar-SA',
    ar: 'ar-SA'
  };

  utterance.lang =
    languageMap[language] ||
    navigator.language ||
    'en-IN';

  utterance.rate = 1;

  utterance.onend = () => {

    this.isSpeaking = false;
    this.cdr.markForCheck();

  };

  utterance.onerror = () => {

    this.isSpeaking = false;
    this.cdr.markForCheck();

  };

  this.isSpeaking = true;

  this.cdr.markForCheck();

  window.speechSynthesis.speak(utterance);

}


/**
 * Stop audio playback.
 */
stopAssistantAudio(): void {

  if (this.activeAudio) {

    this.activeAudio.onended = null;
    this.activeAudio.onerror = null;

    this.activeAudio.pause();
    this.activeAudio.src = '';

    this.activeAudio = null;

  }

  this.revokeActiveAudioUrl();

  if (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {

    window.speechSynthesis.cancel();

  }

  this.isSpeaking = false;

  this.cdr.markForCheck();

}


private revokeActiveAudioUrl(): void {

  if (this.activeAudioUrl) {

    URL.revokeObjectURL(
      this.activeAudioUrl
    );

    this.activeAudioUrl = null;

  }

}


  // ===================================================
  // WORKSPACE NAVIGATION
  // ===================================================

  selectWorkspace(mode: WorkspaceMode): void {

    this.clearWellnessTimer();
    this.stopWellnessNarration();
    this.wellnessIsRunning = false;
    this.wellnessSessionStarted = false;

    if (this.isGroupChat && this.conversationId) {
      this.groupChatService.leaveGroup(this.conversationId);
    }

    this.workspaceMode = mode;
    this.conversationId = undefined;
    this.isGroupChat = false;
    this.messages = [];
    this.message = '';
    this.selectedFile = null;
    this.activeStudyTool = null;
    this.activeWellnessTool = null;
    this.wellnessPlan = null;
    this.wellnessSessionComplete = false;
    this.wellnessError = '';
    this.showMoreWorkspaces = false;
    this.studyToolNotice = '';
    this.speakNextVoiceReply = false;
    this.isLoading = false;
    this.closeSidebar();

    if (mode === 'study') {
      this.loadStudyTodos();
    }

    this.cdr.markForCheck();
    this.scrollMessagesToBottom('auto');
  }


  // ===================================================
  // STUDY TODO LIST (SAVED PER USER IN THIS BROWSER)
  // ===================================================

  private getStudyTodoStorageKey(): string {
    return `ai-chat-study-todos-${this.user?.id || 'guest'}`;
  }

  loadStudyTodos(): void {
    try {
      const saved = localStorage.getItem(this.getStudyTodoStorageKey());
      this.studyTodos = saved ? JSON.parse(saved) as StudyTodo[] : [];
      if (!Array.isArray(this.studyTodos)) {
        this.studyTodos = [];
      }
    } catch (error) {
      console.error('Failed to load study tasks:', error);
      this.studyTodos = [];
    }
  }

  private saveStudyTodos(): void {
    try {
      localStorage.setItem(
        this.getStudyTodoStorageKey(),
        JSON.stringify(this.studyTodos)
      );
    } catch (error) {
      console.error('Failed to save study tasks:', error);
      this.studyToolNotice = 'Could not save tasks in this browser.';
    }
  }

  addStudyTodo(): void {
    const title = this.newTodoTitle.trim();
    if (!title) {
      return;
    }

    this.studyTodos = [
      {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        title,
        completed: false,
        createdAt: new Date().toISOString()
      },
      ...this.studyTodos
    ];

    this.newTodoTitle = '';
    this.saveStudyTodos();
    this.cdr.markForCheck();
  }

  toggleStudyTodo(todoId: string): void {
    this.studyTodos = this.studyTodos.map(todo =>
      todo.id === todoId
        ? { ...todo, completed: !todo.completed }
        : todo
    );
    this.saveStudyTodos();
  }

  deleteStudyTodo(todoId: string): void {
    this.studyTodos = this.studyTodos.filter(todo => todo.id !== todoId);
    this.saveStudyTodos();
  }

  clearCompletedStudyTodos(): void {
    this.studyTodos = this.studyTodos.filter(todo => !todo.completed);
    this.saveStudyTodos();
  }

  get completedStudyTodos(): number {
    return this.studyTodos.filter(todo => todo.completed).length;
  }

  get studyTodoProgress(): number {
    return this.studyTodos.length
      ? Math.round((this.completedStudyTodos / this.studyTodos.length) * 100)
      : 0;
  }


  // ===================================================
  // STUDY TOOL PANELS
  // ===================================================

  openStudyTool(tool: StudyTool): void {
    // Code Playground is a Pro-only Study feature.
    // The editor runs locally in the browser, so this is an
    // application UI entitlement check (not a server execution API).
    if (tool === 'code-editor' && !this.isPro) {
      this.activeStudyTool = null;
      this.studyToolNotice = 'Code Playground is available on the Pro plan.';
      this.cdr.markForCheck();
      this.upgradeToPro();
      return;
    }

    this.activeStudyTool = tool;
    this.studyToolNotice = '';

    if (tool === 'mock-test' || tool === 'explain') {
      this.pendingStudyPdfAction = tool;
    }

    this.cdr.detectChanges();
    this.scrollStudyToolIntoView();
  }

  /** Smoothly bring the selected Study tool panel into view. */
  private scrollStudyToolIntoView(): void {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const container = this.messagesContainer?.nativeElement;
        const panel =
          document.getElementById('active-study-tool-panel') ||
          document.getElementById('active-wellness-panel');

        if (!container || !panel) {
          panel?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
          return;
        }

        const containerRect = container.getBoundingClientRect();
        const panelRect = panel.getBoundingClientRect();
        const targetTop =
          container.scrollTop +
          panelRect.top -
          containerRect.top -
          20;

        container.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth'
        });
      });
    });
  }

  closeStudyTool(): void {
    this.activeStudyTool = null;
    this.studyToolNotice = '';
    this.cdr.markForCheck();
  }


  // ===================================================
  // WELLNESS STUDIO
  // ===================================================

  toggleMoreWorkspaces(): void {
    this.showMoreWorkspaces = !this.showMoreWorkspaces;
    this.cdr.markForCheck();
  }

  openWellnessTool(activity: WellnessActivity): void {
    this.clearWellnessTimer();
    this.stopWellnessNarration();
    this.activeWellnessTool = activity;
    this.wellnessIsRunning = false;
    this.wellnessDuration = 15;
    this.wellnessFocus = activity === 'meditation' ? 'stress reset' : 'low-impact full body';
    this.wellnessFitnessLevel = 'beginner';
    this.wellnessPlan = null;
    this.wellnessSessionStarted = false;
    this.wellnessSessionComplete = false;
    this.wellnessError = '';
    this.wellnessNarrationEnabled = false;
    this.cdr.detectChanges();
    this.scrollStudyToolIntoView();
  }

  closeWellnessTool(): void {
    this.clearWellnessTimer();
    this.stopWellnessNarration();
    this.activeWellnessTool = null;
    this.wellnessPlan = null;
    this.wellnessIsRunning = false;
    this.wellnessSessionStarted = false;
    this.wellnessSessionComplete = false;
    this.wellnessIsRunning = false;
    this.wellnessError = '';
    this.wellnessNarrationEnabled = false;
    this.cdr.markForCheck();
  }

  setWellnessDuration(duration: WellnessDuration): void {
    if (![15, 30, 45].includes(duration)) {
      return;
    }
    this.wellnessDuration = duration;
  }

  generateWellnessPlan(): void {
    if (!this.activeWellnessTool || this.wellnessLoading) {
      return;
    }

    const request: WellnessRequest = {
      activity: this.activeWellnessTool,
      durationMinutes: this.wellnessDuration,
      focus: this.wellnessFocus,
      fitnessLevel: this.wellnessFitnessLevel
    };

    this.wellnessLoading = true;
    this.wellnessError = '';
    this.wellnessPlan = null;
    this.cdr.markForCheck();

    this.wellnessService.generatePlan(request).subscribe({
      next: (response) => {
        this.wellnessPlan = response.plan;
        this.wellnessCurrentStepIndex = 0;
        this.wellnessSecondsRemaining =
          response.plan.steps[0]?.durationSeconds || this.wellnessDuration * 60;
        this.wellnessSessionStarted = false;
        this.wellnessSessionComplete = false;
        this.wellnessLoading = false;
        this.cdr.markForCheck();
        this.scrollStudyToolIntoView();
      },
      error: (error) => {
        console.error('Wellness plan generation failed:', error);
        this.wellnessError =
          error?.error?.message ||
          'Could not create your session right now. Please try again.';
        this.wellnessLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  regenerateWellnessPlan(): void {
    this.wellnessPlan = null;
    this.wellnessSessionStarted = false;
    this.wellnessSessionComplete = false;
    this.generateWellnessPlan();
  }

  startWellnessSession(): void {
    if (!this.wellnessPlan?.steps?.length) {
      return;
    }

    this.wellnessSessionStarted = true;
    this.wellnessSessionComplete = false;
    this.wellnessCurrentStepIndex = 0;
    this.wellnessSecondsRemaining =
      this.wellnessPlan.steps[0].durationSeconds;
    this.wellnessIsRunning = true;
    this.startWellnessTimer();
    this.announceWellnessStep();
    this.cdr.markForCheck();
  }

  resumeWellnessSession(): void {
    if (!this.wellnessPlan || this.wellnessSessionComplete) {
      return;
    }
    this.wellnessIsRunning = true;
    this.startWellnessTimer();
    this.announceWellnessStep();
    this.cdr.markForCheck();
  }

  pauseWellnessSession(): void {
    this.clearWellnessTimer();
    this.wellnessIsRunning = false;
    this.stopWellnessNarration();
    this.cdr.markForCheck();
  }

  private startWellnessTimer(): void {
    this.clearWellnessTimer();
    this.wellnessTimer = setInterval(() => {
      if (!this.wellnessIsRunning) {
        return;
      }

      if (this.wellnessSecondsRemaining > 1) {
        this.wellnessSecondsRemaining -= 1;
      } else {
        this.advanceWellnessStep();
      }

      this.cdr.markForCheck();
    }, 1000);
  }

  private clearWellnessTimer(): void {
    if (this.wellnessTimer) {
      clearInterval(this.wellnessTimer);
      this.wellnessTimer = null;
    }
  }

  nextWellnessStep(): void {
    if (!this.wellnessPlan || this.wellnessSessionComplete) {
      return;
    }
    this.advanceWellnessStep();
    this.cdr.markForCheck();
  }

  private advanceWellnessStep(): void {
    if (!this.wellnessPlan) {
      return;
    }

    const nextIndex = this.wellnessCurrentStepIndex + 1;
    if (nextIndex >= this.wellnessPlan.steps.length) {
      this.completeWellnessSession();
      return;
    }

    this.wellnessCurrentStepIndex = nextIndex;
    this.wellnessSecondsRemaining =
      this.wellnessPlan.steps[nextIndex].durationSeconds;
    this.announceWellnessStep();
  }

  private completeWellnessSession(): void {
    this.clearWellnessTimer();
    this.wellnessIsRunning = false;
    this.wellnessSessionComplete = true;
    this.stopWellnessNarration();
    this.recordWellnessCompletion();
    this.cdr.markForCheck();
  }

  endWellnessSession(): void {
    this.clearWellnessTimer();
    this.stopWellnessNarration();
    this.wellnessIsRunning = false;
    this.wellnessSessionStarted = false;
    this.wellnessSessionComplete = false;
    this.wellnessPlan = null;
    this.wellnessNarrationEnabled = false;
    this.cdr.markForCheck();
  }

  startAnotherWellnessSession(): void {
    const activity = this.activeWellnessTool;
    if (activity) {
      this.openWellnessTool(activity);
    } else {
      this.activeWellnessTool = null;
      this.wellnessSessionComplete = false;
    }
  }

  get wellnessCurrentStep() {
    return this.wellnessPlan?.steps?.[this.wellnessCurrentStepIndex] || null;
  }

  get wellnessTimeDisplay(): string {
    const minutes = Math.floor(this.wellnessSecondsRemaining / 60);
    const seconds = this.wellnessSecondsRemaining % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  get wellnessProgressPercent(): number {
    if (!this.wellnessPlan?.steps?.length) {
      return 0;
    }

    const totalSeconds = this.wellnessPlan.steps.reduce(
      (total, step) => total + step.durationSeconds,
      0
    );
    const elapsedBeforeCurrent = this.wellnessPlan.steps
      .slice(0, this.wellnessCurrentStepIndex)
      .reduce((total, step) => total + step.durationSeconds, 0);
    const currentStep = this.wellnessCurrentStep;
    const elapsedCurrent = currentStep
      ? Math.max(0, currentStep.durationSeconds - this.wellnessSecondsRemaining)
      : 0;

    return Math.min(100, Math.round(
      ((elapsedBeforeCurrent + elapsedCurrent) / Math.max(1, totalSeconds)) * 100
    ));
  }

  formatWellnessDuration(seconds: number): string {
    const safeSeconds = Math.max(0, Math.floor(seconds || 0));
    const minutes = Math.floor(safeSeconds / 60);
    const remainder = safeSeconds % 60;
    return remainder ? `${minutes}m ${remainder}s` : `${minutes} min`;
  }

  toggleWellnessNarration(): void {
    this.wellnessNarrationEnabled = !this.wellnessNarrationEnabled;
    if (this.wellnessNarrationEnabled) {
      this.announceWellnessStep();
    } else {
      this.stopWellnessNarration();
    }
  }

  private announceWellnessStep(): void {
    if (
      !this.wellnessNarrationEnabled ||
      !this.wellnessCurrentStep ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return;
    }

    window.speechSynthesis.cancel();
    const step = this.wellnessCurrentStep;
    const utterance = new SpeechSynthesisUtterance(
      `${step.title}. ${step.description}`
    );
    utterance.rate = this.activeWellnessTool === 'meditation' ? 0.82 : 1;
    utterance.pitch = this.activeWellnessTool === 'meditation' ? 0.9 : 1;
    window.speechSynthesis.speak(utterance);
  }

  private stopWellnessNarration(): void {
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      window.speechSynthesis.cancel();
    }
  }

  private getWellnessStatsKey(): string {
    return `ai-chat-wellness-stats-${this.user?.id || 'guest'}`;
  }

  private getWellnessLocalDateKey(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  loadWellnessStats(): void {
    try {
      const saved = localStorage.getItem(this.getWellnessStatsKey());
      const stats = saved ? JSON.parse(saved) : null;
      const today = this.getWellnessLocalDateKey();
      if (stats?.date === today) {
        this.wellnessTodaySessions = Number(stats.sessions) || 0;
        this.wellnessTodayMinutes = Number(stats.minutes) || 0;
      } else {
        this.wellnessTodaySessions = 0;
        this.wellnessTodayMinutes = 0;
      }
    } catch (error) {
      console.warn('Could not load wellness stats:', error);
      this.wellnessTodaySessions = 0;
      this.wellnessTodayMinutes = 0;
    }
  }

  private recordWellnessCompletion(): void {
    const today = this.getWellnessLocalDateKey();
    this.wellnessTodaySessions += 1;
    this.wellnessTodayMinutes += this.wellnessDuration;

    try {
      localStorage.setItem(this.getWellnessStatsKey(), JSON.stringify({
        date: today,
        sessions: this.wellnessTodaySessions,
        minutes: this.wellnessTodayMinutes
      }));
    } catch (error) {
      console.warn('Could not save wellness stats:', error);
    }
  }


  // ===================================================
  // CODE EDITOR
  // ===================================================

  get codeEditorLineNumbers(): number[] {
    const count = Math.max(1, this.codeEditorCode.split('\\n').length);
    return Array.from({ length: count }, (_, index) => index + 1);
  }

  onCodeEditorKeydown(event: KeyboardEvent): void {
    if (!this.isPro) {
      event.preventDefault();
      this.upgradeToPro();
      return;
    }

    if (event.key !== 'Tab') {
      return;
    }

    const textarea = event.target as HTMLTextAreaElement;
    if (!textarea) {
      return;
    }

    event.preventDefault();

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    this.codeEditorCode =
      this.codeEditorCode.slice(0, start) +
      '  ' +
      this.codeEditorCode.slice(end);

    this.cdr.detectChanges();

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + 2, start + 2);
    });
  }

  runCodeEditor(): void {
    if (!this.isPro) {
      this.upgradeToPro();
      return;
    }

    const frame = this.codePreviewFrame?.nativeElement;

    if (!frame) {
      this.codeEditorStatus = 'error';
      this.codeEditorOutput =
        'The code runner is not ready. Close and reopen the Code Lab, then try again.';
      this.cdr.markForCheck();
      return;
    }

    const token = ++this.codeEditorRunToken;
    const safeSource = JSON.stringify(this.codeEditorCode)
      .replace(/</g, '\\u003c')
      .replace(/\\u2028/g, '\\\\u2028')
      .replace(/\\u2029/g, '\\\\u2029');

    this.codeEditorStatus = 'running';
    this.codeEditorOutput = 'Running JavaScript...';
    this.cdr.markForCheck();

    // JavaScript runs in a separate-origin sandboxed iframe.
    // CSP blocks network connections and external resources.
    frame.srcdoc = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy"
        content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; connect-src 'none'; img-src data:; object-src 'none'; base-uri 'none'; form-action 'none';">
</head>
<body>
<script>
(() => {
  const runToken = ${token};
  const source = ${safeSource};
  const lines = [];

  const printable = (value) => {
    if (typeof value === 'string') return value;
    if (typeof value === 'undefined') return 'undefined';
    try {
      const json = JSON.stringify(value);
      return typeof json === 'string' ? json : String(value);
    } catch (_) {
      return String(value);
    }
  };

  const capture = (...values) => {
    lines.push(values.map(printable).join(' '));
  };

  const sandboxConsole = {
    log: capture,
    info: capture,
    debug: capture,
    warn: (...values) => capture('Warning:', ...values),
    error: (...values) => capture('Error:', ...values)
  };

  const sendResult = (error) => {
    parent.postMessage({
      type: 'study-code-output',
      token: runToken,
      lines,
      error: error || null
    }, '*');
  };

  try {
    const runner = new Function(
      'console',
      '"use strict";\\n' + source
    );

    const result = runner(sandboxConsole);

    Promise.resolve(result)
      .then(() => sendResult(null))
      .catch(error => sendResult(
        error && (error.stack || error.message)
          ? (error.stack || error.message)
          : String(error)
      ));

  } catch (error) {
    sendResult(
      error && (error.stack || error.message)
        ? (error.stack || error.message)
        : String(error)
    );
  }
})();
</script>
</body>
</html>`;

  }

  resetCodeEditor(): void {
    if (!this.isPro) {
      this.upgradeToPro();
      return;
    }

    this.codeEditorCode = `// Welcome to your Study Code Lab!
function greet(name) {
  return \`Hello, \${name}! Keep learning.\`;
}

console.log(greet('Student'));

const marks = [85, 92, 78];
const average = marks.reduce((total, mark) => total + mark, 0) / marks.length;

console.log('Average marks:', average);`;

    this.codeEditorOutput =
      'Run your JavaScript to see the console output here.';

    this.codeEditorStatus = 'idle';
  }

  async copyStudyCode(): Promise<void> {
    if (!this.isPro) {
      this.upgradeToPro();
      return;
    }

    try {
      await navigator.clipboard.writeText(this.codeEditorCode);
      this.studyToolNotice = 'Code copied to clipboard.';
    } catch (error) {
      console.error('Could not copy code:', error);
      this.studyToolNotice =
        'Clipboard access is unavailable in this browser.';
    }

    this.cdr.markForCheck();
  }

  askAiToExplainCode(): void {
    if (!this.isPro) {
      this.upgradeToPro();
      return;
    }

    const code = this.codeEditorCode.trim();

    if (!code) {
      this.studyToolNotice = 'Write some code first.';
      return;
    }

    this.message =
      'Teach me this JavaScript code step by step in beginner-friendly language. Explain what each section does, identify any mistakes, and show a small example of how it runs.\\n\\n```javascript\\n' +
      code +
      '\\n```';

    this.selectedFile = null;
    this.activeStudyTool = null;
    this.workspaceMode = 'study';
    this.studyToolNotice = '';
    this.sendMessage();
  }

  openStudyPdfPicker(
    action: StudyPdfAction,
    input: HTMLInputElement
  ): void {
    this.pendingStudyPdfAction = action;
    input.value = '';
    input.click();
  }

  selectStudyPdf(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      this.studyToolNotice = 'Please choose a PDF lesson file.';
      this.selectedFile = null;
      input.value = '';
      this.cdr.markForCheck();
      return;
    }

    this.selectedFile = file;
    this.studyToolNotice = `${file.name} is ready.`;
    this.cdr.markForCheck();
  }

  runStudyPdfAction(): void {
    if (!this.selectedFile) {
      this.studyToolNotice = 'Choose your lesson PDF first.';
      this.cdr.markForCheck();
      return;
    }

    if (this.isGroupChat) {
      this.studyToolNotice = 'Start a personal study chat to upload a lesson PDF.';
      this.cdr.markForCheck();
      return;
    }

    if (this.pendingStudyPdfAction === 'mock-test') {
      this.message =
        'Create a 10-question multiple-choice mock test based ONLY on the attached lesson PDF. Give four options (A, B, C and D) for each question. Put the answer key in a separate section at the end, with a short explanation for each correct answer. Do not add facts that are not present in the PDF.';
    } else {
      this.message =
        'Teach me the attached lesson PDF step by step in simple language. Explain the important concepts, define key terms, give examples based only on the PDF, and finish with a short revision summary and five practice questions.';
    }

    this.activeStudyTool = null;
    this.studyToolNotice = '';
    this.workspaceMode = 'study';
    this.sendMessage();
  }


  // ===================================================
  // POMODORO TIMER
  // ===================================================

  get pomodoroTimeDisplay(): string {
    const minutes = Math.floor(this.pomodoroSecondsRemaining / 60);
    const seconds = this.pomodoroSecondsRemaining % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  get pomodoroProgressPercent(): number {
    const total = this.pomodoroMode === 'focus' ? 25 * 60 : 5 * 60;
    return Math.max(0, Math.min(100,
      ((total - this.pomodoroSecondsRemaining) / total) * 100
    ));
  }

  setPomodoroMode(mode: 'focus' | 'break'): void {
    this.pausePomodoro();
    this.pomodoroMode = mode;
    this.pomodoroSecondsRemaining = mode === 'focus' ? 25 * 60 : 5 * 60;
    this.pomodoroMessage = mode === 'focus'
      ? 'Focus time. One task at a time.'
      : 'Take a short break and recharge.';
  }

  startPomodoro(): void {
    if (this.pomodoroIsRunning) {
      return;
    }

    if (this.pomodoroSecondsRemaining <= 0) {
      this.pomodoroSecondsRemaining = this.pomodoroMode === 'focus'
        ? 25 * 60
        : 5 * 60;
    }

    this.pomodoroIsRunning = true;
    this.pomodoroMessage = this.pomodoroMode === 'focus'
      ? 'Stay focused. You are doing great.'
      : 'Relax. Your next focus session is coming up.';

    this.pomodoroInterval = setInterval(() => {
      if (this.pomodoroSecondsRemaining > 0) {
        this.pomodoroSecondsRemaining -= 1;
      }

      if (this.pomodoroSecondsRemaining <= 0) {
        this.completePomodoroSession();
      }

      this.cdr.markForCheck();
    }, 1000);
  }

  pausePomodoro(): void {
    this.clearPomodoroInterval();
    this.pomodoroIsRunning = false;
    this.pomodoroMessage = 'Timer paused. Resume whenever you are ready.';
  }

  resetPomodoro(): void {
    this.pausePomodoro();
    this.pomodoroSecondsRemaining = this.pomodoroMode === 'focus'
      ? 25 * 60
      : 5 * 60;
    this.pomodoroMessage = 'Timer reset. Ready when you are.';
  }

  private completePomodoroSession(): void {
    this.clearPomodoroInterval();
    this.pomodoroIsRunning = false;

    if (this.pomodoroMode === 'focus') {
      this.pomodoroCompletedSessions += 1;
      this.pomodoroMode = 'break';
      this.pomodoroSecondsRemaining = 5 * 60;
      this.pomodoroMessage = 'Focus session complete! Take a 5-minute break.';
    } else {
      this.pomodoroMode = 'focus';
      this.pomodoroSecondsRemaining = 25 * 60;
      this.pomodoroMessage = 'Break complete. Ready for another focus session?';
    }
  }

  private clearPomodoroInterval(): void {
    if (this.pomodoroInterval !== null) {
      clearInterval(this.pomodoroInterval);
      this.pomodoroInterval = null;
    }
    this.pomodoroIsRunning = false;
  }


  // ===================================================
  // MUSIC ASSISTANT PROMPTS
  // ===================================================

  askMusicPrompt(prompt: string): void {
    this.workspaceMode = 'music';
    this.message = prompt;
    this.sendMessage();
  }


  // ===================================================
  // FORMAT MARKDOWN FOR THE CHAT DISPLAY
  // ===================================================

  formatMessageContent(content: string): string {
    if (typeof content !== 'string' || !content.trim()) {
      return '';
    }

    // Groq responses can contain real line breaks or escaped "\\n" text.
    // Normalize both before processing Markdown.
    const normalized = content
      .replace(/\r\n?/g, '\n')
      .replace(/\\+r\\+n/gi, '\n')
      .replace(/\\+n/gi, '\n')
      .replace(/\\+r/gi, '\n')
      .replace(/\\+t/gi, '  ')
      .replace(/(^|[ \t])\/n(?=[ \t]|$)/g, '$1\n')
      .replace(/\u200B/g, '')
      .replace(/\u00A0/g, ' ');

    const cleanInline = (value: string): string => value
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/__(.*?)__/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/_(.*?)_/g, '$1')
      .replace(/~~(.*?)~~/g, '$1')
      .replace(/(^|\s)#{1,6}\s*/g, '$1')
      // Turn single Markdown table separators into readable separators.
      // Keep logical OR (||) intact in inline examples.
      .replace(/(?<!\|)\|(?!\|)/g, ' — ')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();

    const lines = normalized.split('\n');
    const output: string[] = [];
    let insideCodeBlock = false;

    const parseTableCells = (line: string): string[] => {
      let row = line.trim();
      if (row.startsWith('|')) row = row.slice(1);
      if (row.endsWith('|')) row = row.slice(0, -1);

      return row
        .split('|')
        .map(cell => cleanInline(cell.replace(/\\\|/g, '|')));
    };

    const isTableSeparator = (line: string): boolean =>
      /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      if (/^\s*```/.test(trimmed)) {
        insideCodeBlock = !insideCodeBlock;
        if (!insideCodeBlock) output.push('');
        continue;
      }

      // Preserve the contents of fenced code blocks.
      if (insideCodeBlock) {
        output.push(line);
        continue;
      }

      if (!trimmed) {
        output.push('');
        continue;
      }

      // Convert Markdown tables to labelled, readable rows.
      if (i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headers = parseTableCells(line);
        i += 1; // Skip the Markdown table separator row.

        while (i + 1 < lines.length) {
          const nextLine = lines[i + 1].trim();
          if (!nextLine || !nextLine.includes('|')) break;

          const values = parseTableCells(nextLine);
          const labelledValues = headers
            .map((header, index) => {
              const value = values[index] || '';
              if (!value) return '';
              return header ? `${header}: ${value}` : value;
            })
            .filter(Boolean);

          if (labelledValues.length) {
            output.push(labelledValues.join('  •  '));
          }
          i += 1;
        }

        continue;
      }

      // Remove standalone Markdown horizontal rules.
      if (/^\s*[-*_]{3,}\s*$/.test(trimmed)) {
        output.push('');
        continue;
      }

      // Remove heading and blockquote markers, and keep list structure.
      const readableLine = line
        .replace(/^\s{0,3}#{1,6}\s*/, '')
        .replace(/^\s*>\s?/, '')
        .replace(/^\s*[-*+]\s+/, '• ')
        .replace(/^\s*(\d+)[.)]\s+/, '$1. ');

      output.push(cleanInline(readableLine));
    }

    return output
      .join('\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // ===================================================
  // SCROLL TO THE LATEST CHAT MESSAGE
  // ===================================================

  private scrollMessagesToBottom(
    behavior: ScrollBehavior = 'smooth'
  ): void {

    // Wait until Angular has rendered the updated message list.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {

        const container =
          this.messagesContainer?.nativeElement;

        if (!container) {
          return;
        }

        container.scrollTo({
          top: container.scrollHeight,
          behavior
        });

      });
    });

  }


  // ===================================================
  // LOAD USER
  // ===================================================

  loadUser(): void {

    const userJson =
      localStorage.getItem(
        'user'
      );


    if (!userJson) {

      this.user =
        null;

      return;

    }


    try {

      this.user =
        JSON.parse(
          userJson
        );


      console.log(
        'Logged-in user:',
        this.user
      );

    }

    catch (error) {

      console.error(
        'Failed to parse user:',
        error
      );


      this.user =
        null;

    }

  }


  // ===================================================
  // FULL NAME
  // ===================================================

  get fullName(): string {

    if (!this.user) {

      return 'User';

    }


    return (

      `${this.user.firstName || ''} ` +

      `${this.user.lastName || ''}`

    ).trim();

  }


  // ===================================================
  // INITIALS
  // ===================================================

  get userInitials(): string {

    if (!this.user) {

      return 'U';

    }


    const first =
      this.user.firstName
        ?.charAt(0)
        .toUpperCase() ||
      '';


    const last =
      this.user.lastName
        ?.charAt(0)
        .toUpperCase() ||
      '';


    return (
      first + last
    ) || 'U';

  }


  // ===================================================
  // PRO
  // ===================================================

  get isPro(): boolean {

    return (
      this.user?.plan ===
      'pro'
    );

  }


  // ===================================================
  // ADMIN
  // ===================================================

  get isAdmin(): boolean {

    return (
      this.user?.role ===
      'admin'
    );

  }


  // ===================================================
  // EMAIL CONVERSATION PDF
  // ===================================================

  emailConversationPdf(): void {

    if (!this.conversationId) {

      console.warn(
        'No conversation selected'
      );

      return;

    }


    if (this.isEmailingPdf) {

      return;

    }


    this.isEmailingPdf =
      true;


    this.cdr.markForCheck();


    this.chatService
      .emailConversationPdf(
        this.conversationId
      )
      .pipe(

        finalize(() => {

          this.isEmailingPdf =
            false;

          this.cdr.markForCheck();

        })

      )
      .subscribe({

        next: (
          response
        ) => {

          console.log(
            'Conversation PDF emailed:',
            response
          );

        },


        error: (
          error
        ) => {

          console.error(
            'Email PDF failed:',
            error
          );

        }

      });

  }


  // ===================================================
  // USER MENU
  // ===================================================

  toggleUserMenu(): void {

    this.showUserMenu =
      !this.showUserMenu;

  }


  // ===================================================
  // CLOSE USER MENU
  // ===================================================

  closeUserMenu(): void {

    this.showUserMenu =
      false;

  }


  // ===================================================
  // COPY MESSAGE
  // ===================================================

  copyMessage(
    content: string
  ): void {

    navigator.clipboard
      .writeText(
        content
      )
      .then(() => {

        console.log(
          'Message copied successfully'
        );

      })

      .catch((error) => {

        console.error(
          'Copy failed:',
          error
        );

      });

  }

  // ===================================================
// OPEN CREATE GROUP MODAL
// ===================================================

openCreateGroupModal(): void {

  this.newGroupTitle =
    '';

  this.showCreateGroupModal =
    true;

  this.cdr.markForCheck();

}


// ===================================================
// CLOSE CREATE GROUP MODAL
// ===================================================

closeCreateGroupModal(): void {

  if (this.isCreatingGroup) {

    return;

  }


  this.showCreateGroupModal =
    false;

  this.newGroupTitle =
    '';

  this.cdr.markForCheck();

}


// ===================================================
// CREATE GROUP
// ===================================================

createGroup(): void {

  const title =
    this.newGroupTitle.trim();


  if (!title) {

    return;

  }


  if (this.isCreatingGroup) {

    return;

  }


  this.isCreatingGroup =
    true;


  this.cdr.markForCheck();


  this.groupChatService
    .createGroup(title)
    .pipe(

      finalize(() => {

        this.isCreatingGroup =
          false;

        this.cdr.markForCheck();

      })

    )
    .subscribe({

      next: (
        response
      ) => {

        console.log(
          '✅ Group created:',
          response
        );


        this.showCreateGroupModal =
          false;


        this.newGroupTitle =
          '';


        // Refresh sidebar
        this.loadConversations();


        // ---------------------------------------------
        // Open newly created group
        // ---------------------------------------------

        const newConversation:
          Conversation = {

          id:
            response.conversationId,

          title:
            response.title,

          updatedAt:
            new Date().toISOString(),

          messageCount:
            0,

          isGroup:
            true

        };


        this.openConversation(
          newConversation
        );


        this.cdr.markForCheck();

      },


      error: (
        error
      ) => {

        console.error(
          '❌ Create group failed:',
          error
        );


        this.cdr.markForCheck();

      }

    });

}

// ===================================================
// OPEN GROUP INFO
// ===================================================

openGroupInfo(): void {

  if (
    !this.isGroupChat ||
    !this.conversationId
  ) {

    return;

  }


  this.showGroupInfoModal =
    true;


  this.inviteLink =
    '';

  this.inviteCopied =
    false;


  this.loadGroupMembers();

  this.cdr.markForCheck();

}


// ===================================================
// CLOSE GROUP INFO
// ===================================================

closeGroupInfo(): void {

  if (this.isCreatingInvite) {

    return;

  }


  this.showGroupInfoModal =
    false;

  this.cdr.markForCheck();

}


// ===================================================
// LOAD GROUP MEMBERS
// ===================================================

loadGroupMembers(): void {

  if (!this.conversationId) {

    return;

  }


  this.isLoadingMembers =
    true;


  this.groupChatService
    .getGroupMembers(
      this.conversationId
    )
    .pipe(

      finalize(() => {

        this.isLoadingMembers =
          false;

        this.cdr.markForCheck();

      })

    )
    .subscribe({

      next: (
        response
      ) => {

        this.groupMembers =
          response.members || [];

      },


      error: (
        error
      ) => {

        console.error(
          '❌ Failed to load group members:',
          error
        );


        this.groupMembers =
          [];

      }

    });

}


// ===================================================
// CREATE INVITE LINK
// ===================================================

createInviteLink(): void {

  if (
    !this.conversationId
  ) {

    return;

  }


  if (this.isCreatingInvite) {

    return;

  }


  this.isCreatingInvite =
    true;


  this.inviteCopied =
    false;


  this.groupChatService
    .createInvite(
      this.conversationId
    )
    .pipe(

      finalize(() => {

        this.isCreatingInvite =
          false;

        this.cdr.markForCheck();

      })

    )
    .subscribe({

      next: (
        response
      ) => {

        console.log(
          '✅ Invite created:',
          response
        );


        const baseUrl =
          window.location.origin;


        this.inviteLink =
          `${baseUrl}/join/group/${response.token}`;


        this.cdr.markForCheck();

      },


      error: (
        error
      ) => {

        console.error(
          '❌ Invite creation failed:',
          error
        );

      }

    });

}


// ===================================================
// COPY INVITE LINK
// ===================================================

copyInviteLink(): void {

  if (!this.inviteLink) {

    return;

  }


  navigator.clipboard
    .writeText(
      this.inviteLink
    )
    .then(() => {

      this.inviteCopied =
        true;


      this.cdr.markForCheck();


      setTimeout(() => {

        this.inviteCopied =
          false;

        this.cdr.markForCheck();

      }, 2000);

    })

    .catch((error) => {

      console.error(
        '❌ Failed to copy invite:',
        error
      );

    });

}

// ===================================================
// CHECK GROUP OWNER
// ===================================================

isGroupOwner(
  member: GroupMember
): boolean {

  const memberId =
    typeof member.userId === 'string'
      ? member.userId
      : member.userId._id;


  return (
    member.role === 'owner' &&
    !!this.user &&
    memberId === this.user.id
  );

}


// ===================================================
// REMOVE MEMBER
// ===================================================

removeGroupMember(
  member: GroupMember
): void {

  if (
    !this.conversationId ||
    !this.user
  ) {

    return;

  }


  const memberId =
    typeof member.userId === 'string'
      ? member.userId
      : member.userId._id;


  // -----------------------------------------------
  // Owner cannot remove themselves
  // -----------------------------------------------

  if (
    memberId === this.user.id
  ) {

    return;

  }


  this.groupChatService
    .removeGroupMember(

      this.conversationId,

      memberId

    )
    .subscribe({

      next: () => {

        console.log(
          '✅ Member removed'
        );


        this.loadGroupMembers();

      },


      error: (
        error
      ) => {

        console.error(
          '❌ Remove member failed:',
          error
        );

      }

    });

}

// ===================================================
// CURRENT CONVERSATION TITLE
// ===================================================

getCurrentConversationTitle(): string {

  const conversation =
    this.conversations.find(
      item =>
        item.id ===
        this.conversationId
    );


  return (
    conversation?.title ||
    (
      this.isGroupChat
        ? 'Group Chat'
        : 'Chat'
    )
  );

}


  // ===================================================
  // REGENERATE
  // ===================================================

  regenerateMessage(
    messageIndex: number
  ): void {

    if (
      this.isLoading ||
      this.regeneratingMessageIndex !==
        null
    ) {

      return;

    }


    if (!this.conversationId) {

      console.warn(
        'No conversation selected'
      );

      return;

    }


    const lastMessageIndex =
      this.messages.length - 1;


    if (
      messageIndex !==
      lastMessageIndex
    ) {

      console.warn(
        'Only the latest ECHOVERSE NOVA response can be regenerated'
      );

      return;

    }


    const message =
      this.messages[
        messageIndex
      ];


    if (
      message.role !==
      'assistant'
    ) {

      return;

    }


    this.regeneratingMessageIndex =
      messageIndex;


    this.cdr.markForCheck();


    this.chatService
      .regenerateResponse(
        this.conversationId
      )
      .pipe(

        finalize(() => {

          this.regeneratingMessageIndex =
            null;

          this.cdr.markForCheck();

        })

      )
      .subscribe({

        next: (
          response
        ) => {

          console.log(
            'Regenerated response:',
            response
          );


          this.messages[
            messageIndex
          ] = {

            _id:
              response.messageId,

            role:
              'assistant',

            content:
              response.content,

            feedback:
              null

          };


          this.cdr.markForCheck();

        },


        error: (
          error
        ) => {

          console.error(
            'Regenerate failed:',
            error
          );


          this.cdr.markForCheck();

        }

      });

  }


  // ===================================================
  // FEEDBACK
  // ===================================================

  giveFeedback(
    messageIndex: number,
    feedback:
      'up' |
      'down'
  ): void {

    const message =
      this.messages[
        messageIndex
      ];


    if (
      !message ||
      message.role !==
        'assistant'
    ) {

      return;

    }


    if (!this.conversationId) {

      return;

    }


    const messageId =
      message._id ||
      message.id;


    if (!messageId) {

      console.warn(
        'Message ID missing'
      );

      return;

    }


    this.feedbackLoading =
      messageIndex;


    this.chatService
      .sendFeedback(
        this.conversationId,
        messageId,
        feedback
      )
      .pipe(

        finalize(() => {

          this.feedbackLoading =
            null;

          this.cdr.markForCheck();

        })

      )
      .subscribe({

        next: (
          response
        ) => {

          console.log(
            'Feedback saved:',
            response
          );


          this.messages[
            messageIndex
          ].feedback =
            feedback;


          this.cdr.markForCheck();

        },


        error: (
          error
        ) => {

          console.error(
            'Feedback failed:',
            error
          );

        }

      });

  }


  // ===================================================
  // UPGRADE
  // ===================================================

  upgradeToPro(): void {

    this.closeUserMenu();


    this.router.navigate([
      '/pricing'
    ]);

  }


  // ===================================================
  // ADMIN PANEL
  // ===================================================

  openAdminPanel(): void {

    this.closeUserMenu();


    this.router.navigate([
      '/admin'
    ]);

  }


  // ===================================================
  // LOAD CONVERSATIONS
  // ===================================================

  loadConversations(): void {

    this.chatService
      .getConversations()
      .subscribe({

        next: (
          data: any
        ) => {

          this.conversations =
            data;


          this.isLoading =
            false;


          this.cdr.markForCheck();

        },


        error: (
          error: any
        ) => {

          console.error(
            error
          );


          this.cdr.markForCheck();

        }

      });

  }


  // ===================================================
  // FILTER CONVERSATIONS
  // ===================================================

  get filteredConversations():
    Conversation[] {

    const search =
      this.conversationSearch
        .trim()
        .toLowerCase();


    if (!search) {

      return this.conversations;

    }


    return this.conversations.filter(
      conversation =>
        conversation.title
          ?.toLowerCase()
          .includes(search)
    );

  }


  // ===================================================
  // SELECT FILE
  // ===================================================

  selectFile(
    event: Event
  ): void {

    const input =
      event.target as
        HTMLInputElement;


    if (
      input.files &&
      input.files.length > 0
    ) {

      this.selectedFile =
        input.files[0];

    }

  }


  // ===================================================
  // REMOVE FILE
  // ===================================================

  removeFile(): void {

    this.selectedFile =
      null;

  }


  // ===================================================
  // SEND NORMAL MESSAGE
  // ===================================================

// ===================================================
// SEND MESSAGE
// ===================================================

sendMessage(): void {

  if (this.workspaceMode === 'home') {
    this.workspaceMode = 'chat';
  }

  const message =
    this.message.trim();


  const file =
    this.selectedFile;


  // -----------------------------------------------
  // Nothing to send
  // -----------------------------------------------

  if (
    !message &&
    !file
  ) {

    return;

  }


  // =================================================
  // GROUP CHAT
  // =================================================

  if (
    this.isGroupChat
  ) {

    // ---------------------------------------------
    // Group chat currently supports text messages
    // ---------------------------------------------

    if (file) {

      console.warn(
        'File attachments for group chat will be added next.'
      );

      return;

    }


    if (
      !this.conversationId
    ) {

      console.warn(
        'No group conversation selected'
      );

      return;

    }


    // ---------------------------------------------
    // Clear input
    // ---------------------------------------------

    this.message =
      '';


    // ---------------------------------------------
    // Show loading state
    // ---------------------------------------------

    this.isLoading =
      true;


    this.cdr.markForCheck();
    this.scrollMessagesToBottom();


    // ---------------------------------------------
    // Send through Socket.IO
    // ---------------------------------------------

    this.groupChatService.sendGroupMessage(

      this.conversationId,

      message

    );


    return;

  }


  // =================================================
  // PERSONAL CHAT
  // =================================================

  this.message =
    '';


  this.selectedFile =
    null;


  // -----------------------------------------------
  // Optimistic user message
  // -----------------------------------------------

  this.messages.push({

    role:
      'user',

    content:
      message ||
      file?.name ||
      'Attachment'

  });


  this.isLoading =
    true;


  this.cdr.markForCheck();
  this.scrollMessagesToBottom();


  this.chatService
    .sendMessage(

      message,

      this.conversationId,

      file ||
      undefined

    )
    .pipe(

      finalize(() => {

        this.isLoading =
          false;

        this.cdr.markForCheck();

      })

    )
    .subscribe({

      next: (
        response
      ) => {

        console.log(
          'Chat response:',
          response
        );


        this.conversationId =
          response.conversationId;


        const assistantText =
          response?.assistantMessage?.content || '';


        this.messages.push({

          _id:

            response
              ?.assistantMessage
              ?._id ||

            response
              ?.assistantMessage
              ?.id,

          role:
            'assistant',

          content:
            assistantText,

          feedback:
            null

        });

        this.scrollMessagesToBottom();

        // Speak the ECHOVERSE NOVA response only for a voice-originated
        // question. Typed chat remains text-only.
        if (this.speakNextVoiceReply) {

          this.speakNextVoiceReply = false;

          if (assistantText.trim()) {

            console.log('🔊 Generating spoken ECHOVERSE NOVA reply...');

            this.playAssistantAudio(assistantText);

          }

        }


        this.isLoading =
          false;


        this.cdr.markForCheck();


        this.loadConversations();

      },


      error: (
        error
      ) => {

        console.error(
          'Chat API error:',
          error
        );


        // Do not carry voice state into the next message if this fails.
        this.speakNextVoiceReply = false;


        this.isLoading =
          false;


        if (

          error.status ===
            403 &&

          error.error?.code ===
            'CHAT_LIMIT_REACHED'

        ) {

          this.messages.push({

            role:
              'assistant',

            content:
              'You have reached the 3-message Demo limit for this conversation. Please upgrade to Pro for unlimited chats.'

          });


          this.cdr.markForCheck();
          this.scrollMessagesToBottom();

          return;

        }


        this.messages.push({

          role:
            'assistant',

          content:
            'Sorry, something went wrong while processing your request.'

        });


        this.cdr.markForCheck();
        this.scrollMessagesToBottom();

      }

    });

}


  // ===================================================
  // OPEN CONVERSATION
  // ===================================================

// ===================================================
// OPEN CONVERSATION
// ===================================================

openConversation(
  conversation: Conversation
): void {

  // -----------------------------------------------
  // Leave previous group if necessary
  // -----------------------------------------------

  if (
    this.isGroupChat &&
    this.conversationId
  ) {

    this.groupChatService.leaveGroup(
      this.conversationId
    );

  }


  // -----------------------------------------------
  // Set current conversation
  // -----------------------------------------------

  this.conversationId =
    conversation.id;

  this.workspaceMode = 'chat';
  this.activeStudyTool = null;

  // -----------------------------------------------
  // Set chat type
  // -----------------------------------------------

  this.isGroupChat =
    conversation.isGroup === true;


  this.isLoading =
    true;


  this.messages =
    [];


  this.cdr.markForCheck();


  // =================================================
  // GROUP CHAT
  // =================================================

  if (this.isGroupChat) {

    this.groupChatService
      .getGroupConversation(
        conversation.id
      )
      .pipe(

        finalize(() => {

          this.isLoading =
            false;

          this.cdr.markForCheck();

        })

      )
      .subscribe({

        next: (
          data: any
        ) => {

          console.log(
            '👥 Group conversation:',
            data
          );


          // -----------------------------------------
          // Load existing messages
          // -----------------------------------------

          this.messages =
            (data.messages || [])
              .map(
                (message: any) => ({

                  ...message,

                  _id:
                    message._id ||
                    message.id,

                  feedback:
                    message.feedback ||
                    null

                })
              );


          // -----------------------------------------
          // Join Socket.IO room
          // -----------------------------------------

          this.groupChatService.onConnect(
            () => {

              this.groupChatService.joinGroup(
                conversation.id
              );

            }
          );


          // -----------------------------------------
          // Socket may already be connected
          // -----------------------------------------

          if (
            this.groupChatService.isConnected()
          ) {

            this.groupChatService.joinGroup(
              conversation.id
            );

          }


          this.cdr.markForCheck();
          this.scrollMessagesToBottom('auto');

        },


        error: (
          error: any
        ) => {

          console.error(
            '❌ Failed to load group:',
            error
          );


          this.messages = [];


          this.cdr.markForCheck();

        }

      });


    return;

  }


  // =================================================
  // PERSONAL CHAT
  // =================================================

  this.chatService
    .getConversation(
      conversation.id
    )
    .pipe(

      finalize(() => {

        this.isLoading =
          false;

        this.cdr.markForCheck();
        this.scrollMessagesToBottom('auto');

      })

    )
    .subscribe({

      next: (
        data: any
      ) => {

        this.messages =
          (data.messages || [])
            .map(
              (message: any) => ({

                ...message,

                _id:
                  message._id ||
                  message.id,

                feedback:
                  message.feedback ||
                  null

              })
            );


        this.cdr.markForCheck();

      },


      error: (
        error: any
      ) => {

        console.error(
          '❌ Failed to load conversation:',
          error
        );


        this.messages = [];


        this.cdr.markForCheck();

      }

    });

}


  // ===================================================
  // EXPORT CONVERSATION PDF
  // ===================================================

  exportConversationPdf(): void {

    if (!this.conversationId) {

      console.warn(
        'No conversation selected'
      );

      return;

    }


    this.chatService
      .exportConversationPdf(
        this.conversationId
      )
      .subscribe({

        next: (
          blob: Blob
        ) => {

          const url =
            window.URL.createObjectURL(
              blob
            );


          const anchor =
            document.createElement(
              'a'
            );


          anchor.href =
            url;


          anchor.download =
            'ai-conversation.pdf';


          anchor.click();


          window.URL.revokeObjectURL(
            url
          );

        },


        error: (
          error
        ) => {

          console.error(
            'PDF export failed:',
            error
          );

        }

      });

  }


  // ===================================================
  // NEW CHAT
  // ===================================================

// ===================================================
// NEW CHAT
// ===================================================

newChat(): void {

  this.clearWellnessTimer();
  this.stopWellnessNarration();
  this.wellnessIsRunning = false;
  this.wellnessSessionStarted = false;
  this.activeWellnessTool = null;
  this.wellnessPlan = null;
  this.wellnessSessionComplete = false;
  this.wellnessError = '';
  this.showMoreWorkspaces = false;

  this.workspaceMode = 'home';
  this.activeStudyTool = null;
  this.studyToolNotice = '';
  this.speakNextVoiceReply = false;

  // -----------------------------------------------
  // Leave group room
  // -----------------------------------------------

  if (
    this.isGroupChat &&
    this.conversationId
  ) {

    this.groupChatService.leaveGroup(
      this.conversationId
    );

  }


  this.isLoading =
    false;


  this.conversationId =
    undefined;


  this.isGroupChat =
    false;


  this.messages =
    [];


  this.message =
    '';


  this.selectedFile =
    null;


  this.cdr.markForCheck();

}

  // ===================================================
  // LOGOUT
  // ===================================================

  logout(): void {

    this.closeUserMenu();


    this.authService
      .logout()
      .subscribe({

        next: () => {

          console.log(
            'Logout successful'
          );


          this.clearLocalAuth();

        },


        error: (
          error
        ) => {

          console.error(
            'Logout API error:',
            error
          );


          this.clearLocalAuth();

        }

      });

  }


  // ===================================================
  // CLEAR AUTH
  // ===================================================

  private clearLocalAuth(): void {

    // -----------------------------------------------
    // Disconnect socket first
    // -----------------------------------------------

    this.groupChatService.disconnect();


    localStorage.removeItem(
      'accessToken'
    );


    localStorage.removeItem(
      'refreshToken'
    );


    localStorage.removeItem(
      'user'
    );


    this.router.navigate([
      '/login'
    ]);

  }

}