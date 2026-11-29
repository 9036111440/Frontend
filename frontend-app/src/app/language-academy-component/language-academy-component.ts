import {
  Component,
  ChangeDetectorRef,
  EventEmitter,
  OnDestroy,
  Output
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LanguageAcademyService } from '../services/language-academy.service';
import type { LanguageMentorTurn } from '../services/language-academy.service';

export type LanguageId = 'hindi' | 'french' | 'japanese';
type AcademyView = 'catalog' | 'course' | 'lesson' | 'mentor' | 'test' | 'result';

interface VocabularyItem {
  phrase: string;
  roman: string;
  meaning: string;
}

interface LanguageLesson {
  id: string;
  title: string;
  subtitle: string;
  goal: string;
  grammarNote: string;
  sample: string;
  sampleRoman: string;
  sampleMeaning: string;
  vocabulary: VocabularyItem[];
}

interface LanguageCourse {
  id: LanguageId;
  name: string;
  nativeName: string;
  locale: string;
  flag: string;
  accent: string;
  description: string;
  greeting: string;
  lessons: LanguageLesson[];
}

interface QuizQuestion {
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

interface AcademyProgress {
  completedLessons: Record<LanguageId, string[]>;
  passedTests: Record<LanguageId, boolean>;
  bestScores: Record<LanguageId, number>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

const COURSES: LanguageCourse[] = [
  {
    id: 'hindi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    locale: 'hi-IN',
    flag: '🇮🇳',
    accent: 'saffron',
    description: 'Everyday Hindi, greetings and confident conversations.',
    greeting: 'नमस्ते! चलिए सीखते हैं।',
    lessons: [
      {
        id: 'greetings', title: 'Hello & greetings', subtitle: 'Start a friendly conversation',
        goal: 'Greet someone and ask how they are.',
        grammarNote: '“आप” is a polite way to say “you”. “कैसे हैं?” is a respectful way to ask how someone is.',
        sample: 'नमस्ते! आप कैसे हैं?', sampleRoman: 'Namaste! Aap kaise hain?', sampleMeaning: 'Hello! How are you?',
        vocabulary: [
          { phrase: 'नमस्ते', roman: 'namaste', meaning: 'Hello / greetings' },
          { phrase: 'सुप्रभात', roman: 'suprabhaat', meaning: 'Good morning' },
          { phrase: 'आप कैसे हैं?', roman: 'aap kaise hain?', meaning: 'How are you? (polite)' },
          { phrase: 'मैं ठीक हूँ', roman: 'main theek hoon', meaning: 'I am fine' },
          { phrase: 'फिर मिलेंगे', roman: 'phir milenge', meaning: 'See you again' }
        ]
      },
      {
        id: 'introductions', title: 'Introduce yourself', subtitle: 'Names, hometowns and introductions',
        goal: 'Say your name and where you are from.',
        grammarNote: '“मेरा नाम … है” means “My name is …”. Replace the dots with your name.',
        sample: 'मेरा नाम आरव है। मैं चेन्नई से हूँ।', sampleRoman: 'Mera naam Aarav hai. Main Chennai se hoon.', sampleMeaning: 'My name is Aarav. I am from Chennai.',
        vocabulary: [
          { phrase: 'मेरा नाम … है', roman: 'mera naam … hai', meaning: 'My name is …' },
          { phrase: 'आपका नाम क्या है?', roman: 'aapka naam kya hai?', meaning: 'What is your name?' },
          { phrase: 'मैं … से हूँ', roman: 'main … se hoon', meaning: 'I am from …' },
          { phrase: 'आपसे मिलकर खुशी हुई', roman: 'aapse milkar khushi hui', meaning: 'Nice to meet you' },
          { phrase: 'मैं विद्यार्थी हूँ', roman: 'main vidyaarthi hoon', meaning: 'I am a student' }
        ]
      },
      {
        id: 'polite', title: 'Polite words', subtitle: 'Be kind and courteous',
        goal: 'Use please, thank you and apology phrases.',
        grammarNote: '“कृपया” means “please”. “जी” can be added to make a response sound respectful.',
        sample: 'कृपया धीरे बोलिए। धन्यवाद!', sampleRoman: 'Kripya dheere boliye. Dhanyavaad!', sampleMeaning: 'Please speak slowly. Thank you!',
        vocabulary: [
          { phrase: 'धन्यवाद', roman: 'dhanyavaad', meaning: 'Thank you' },
          { phrase: 'कृपया', roman: 'kripya', meaning: 'Please' },
          { phrase: 'माफ़ कीजिए', roman: 'maaf kijiye', meaning: 'Excuse me / sorry' },
          { phrase: 'कोई बात नहीं', roman: 'koi baat nahin', meaning: 'No problem' },
          { phrase: 'बहुत अच्छा', roman: 'bahut achchha', meaning: 'Very good' }
        ]
      },
      {
        id: 'daily', title: 'Everyday conversation', subtitle: 'Understand and respond naturally',
        goal: 'Ask for help and keep a simple conversation going.',
        grammarNote: '“मुझे … चाहिए” means “I need …”. “क्या आप …?” is a polite way to make a request.',
        sample: 'मुझे पानी चाहिए। क्या आप मदद कर सकते हैं?', sampleRoman: 'Mujhe paani chahiye. Kya aap madad kar sakte hain?', sampleMeaning: 'I need water. Can you help?',
        vocabulary: [
          { phrase: 'हाँ', roman: 'haan', meaning: 'Yes' },
          { phrase: 'नहीं', roman: 'nahin', meaning: 'No' },
          { phrase: 'मुझे समझ नहीं आया', roman: 'mujhe samajh nahin aaya', meaning: 'I did not understand' },
          { phrase: 'धीरे बोलिए', roman: 'dheere boliye', meaning: 'Please speak slowly' },
          { phrase: 'मदद कीजिए', roman: 'madad kijiye', meaning: 'Please help me' }
        ]
      }
    ]
  },
  {
    id: 'french',
    name: 'French',
    nativeName: 'Français',
    locale: 'fr-FR',
    flag: '🇫🇷',
    accent: 'blue',
    description: 'Useful French for introductions, travel and daily life.',
    greeting: 'Bonjour ! On apprend ensemble.',
    lessons: [
      {
        id: 'greetings', title: 'Bonjour & greetings', subtitle: 'Say hello with confidence',
        goal: 'Greet people and ask how they are.',
        grammarNote: '“Bonjour” works for hello and good morning/day. “Vous” is the polite or plural form of “you”.',
        sample: 'Bonjour ! Comment allez-vous ?', sampleRoman: 'bon-zhoor! koh-mahn tah-lay voo?', sampleMeaning: 'Hello! How are you? (polite)',
        vocabulary: [
          { phrase: 'Bonjour', roman: 'bon-zhoor', meaning: 'Hello / good morning' },
          { phrase: 'Bonsoir', roman: 'bon-swahr', meaning: 'Good evening' },
          { phrase: 'Salut', roman: 'sa-lü', meaning: 'Hi / bye (informal)' },
          { phrase: 'Comment allez-vous ?', roman: 'koh-mahn tah-lay voo?', meaning: 'How are you? (polite)' },
          { phrase: 'Ça va bien', roman: 'sah vah byan', meaning: 'I am doing well' }
        ]
      },
      {
        id: 'introductions', title: 'Se présenter', subtitle: 'Introduce yourself',
        goal: 'Share your name and where you come from.',
        grammarNote: '“Je m’appelle …” means “My name is …”. “Je viens de …” means “I come from …”.',
        sample: 'Je m’appelle Maya. Je viens de Chennai.', sampleRoman: 'zhuh mah-pell Maya. zhuh vyan duh Chennai.', sampleMeaning: 'My name is Maya. I come from Chennai.',
        vocabulary: [
          { phrase: 'Je m’appelle …', roman: 'zhuh mah-pell …', meaning: 'My name is …' },
          { phrase: 'Comment vous appelez-vous ?', roman: 'koh-mahn voo zah-play voo?', meaning: 'What is your name? (polite)' },
          { phrase: 'Je viens de …', roman: 'zhuh vyan duh …', meaning: 'I come from …' },
          { phrase: 'Enchanté(e)', roman: 'ahn-shahn-tay', meaning: 'Nice to meet you' },
          { phrase: 'Je suis étudiant(e)', roman: 'zhuh swee ay-tu-dyan(t)', meaning: 'I am a student' }
        ]
      },
      {
        id: 'polite', title: 'Polite expressions', subtitle: 'Please, thank you and sorry',
        goal: 'Use courteous expressions in everyday situations.',
        grammarNote: '“S’il vous plaît” is the polite “please”. “Merci beaucoup” adds emphasis: “thank you very much”.',
        sample: 'Un café, s’il vous plaît. Merci beaucoup !', sampleRoman: 'uhn kah-fay, seel voo play. mehr-see boh-koo!', sampleMeaning: 'A coffee, please. Thank you very much!',
        vocabulary: [
          { phrase: 'Merci', roman: 'mehr-see', meaning: 'Thank you' },
          { phrase: 'Merci beaucoup', roman: 'mehr-see boh-koo', meaning: 'Thank you very much' },
          { phrase: 'S’il vous plaît', roman: 'seel voo play', meaning: 'Please (polite)' },
          { phrase: 'Excusez-moi', roman: 'ex-kü-zay mwah', meaning: 'Excuse me' },
          { phrase: 'Je suis désolé(e)', roman: 'zhuh swee day-zoh-lay', meaning: 'I am sorry' }
        ]
      },
      {
        id: 'daily', title: 'Au quotidien', subtitle: 'Simple daily conversations',
        goal: 'Understand simple answers and ask for help.',
        grammarNote: '“Je ne comprends pas” means “I do not understand”. “Pouvez-vous … ?” is a polite request.',
        sample: 'Je ne comprends pas. Pouvez-vous répéter ?', sampleRoman: 'zhuh nuh kohm-prahn pah. poo-vay voo ray-pay-tay?', sampleMeaning: 'I do not understand. Can you repeat?',
        vocabulary: [
          { phrase: 'Oui', roman: 'wee', meaning: 'Yes' },
          { phrase: 'Non', roman: 'nohn', meaning: 'No' },
          { phrase: 'Je ne comprends pas', roman: 'zhuh nuh kohm-prahn pah', meaning: 'I do not understand' },
          { phrase: 'Parlez lentement', roman: 'par-lay lahn-tuh-mahn', meaning: 'Speak slowly' },
          { phrase: 'À bientôt', roman: 'ah byan-toh', meaning: 'See you soon' }
        ]
      }
    ]
  },
  {
    id: 'japanese',
    name: 'Japanese',
    nativeName: '日本語',
    locale: 'ja-JP',
    flag: '🇯🇵',
    accent: 'pink',
    description: 'Begin with useful Japanese phrases, hiragana-friendly speech and polite forms.',
    greeting: 'こんにちは！いっしょに日本語を勉強しましょう。',
    lessons: [
      {
        id: 'greetings', title: 'あいさつ · Greetings', subtitle: 'Say hello throughout the day',
        goal: 'Choose a suitable greeting and ask how someone is.',
        grammarNote: 'Japanese greetings often depend on the time of day. “こんにちは” is a common daytime greeting.',
        sample: 'こんにちは。お元気ですか？', sampleRoman: 'Konnichiwa. Ogenki desu ka?', sampleMeaning: 'Hello. How are you?',
        vocabulary: [
          { phrase: 'こんにちは', roman: 'konnichiwa', meaning: 'Hello / good afternoon' },
          { phrase: 'おはようございます', roman: 'ohayou gozaimasu', meaning: 'Good morning (polite)' },
          { phrase: 'こんばんは', roman: 'konbanwa', meaning: 'Good evening' },
          { phrase: 'お元気ですか？', roman: 'ogenki desu ka?', meaning: 'How are you?' },
          { phrase: 'またね', roman: 'mata ne', meaning: 'See you' }
        ]
      },
      {
        id: 'introductions', title: '自己紹介 · Introductions', subtitle: 'Share your name',
        goal: 'Introduce yourself and ask another person’s name.',
        grammarNote: '“私の名前は … です” means “My name is …”. “です” makes the statement polite.',
        sample: 'はじめまして。私の名前はミナです。', sampleRoman: 'Hajimemashite. Watashi no namae wa Mina desu.', sampleMeaning: 'Nice to meet you. My name is Mina.',
        vocabulary: [
          { phrase: 'はじめまして', roman: 'hajimemashite', meaning: 'Nice to meet you (first meeting)' },
          { phrase: '私の名前は … です', roman: 'watashi no namae wa … desu', meaning: 'My name is …' },
          { phrase: 'お名前は何ですか？', roman: 'onamae wa nan desu ka?', meaning: 'What is your name? (polite)' },
          { phrase: '私は学生です', roman: 'watashi wa gakusei desu', meaning: 'I am a student' },
          { phrase: 'よろしくお願いします', roman: 'yoroshiku onegaishimasu', meaning: 'Pleased to meet you / I look forward to knowing you' }
        ]
      },
      {
        id: 'polite', title: 'ていねいな言葉 · Polite words', subtitle: 'Show appreciation and courtesy',
        goal: 'Use please, thank you and apology phrases.',
        grammarNote: '“お願いします” is a common polite request expression. “すみません” can mean excuse me or sorry.',
        sample: 'ありがとうございます。お願いします。', sampleRoman: 'Arigatou gozaimasu. Onegaishimasu.', sampleMeaning: 'Thank you very much. Please.',
        vocabulary: [
          { phrase: 'ありがとうございます', roman: 'arigatou gozaimasu', meaning: 'Thank you very much' },
          { phrase: 'お願いします', roman: 'onegaishimasu', meaning: 'Please / I request your help' },
          { phrase: 'すみません', roman: 'sumimasen', meaning: 'Excuse me / sorry' },
          { phrase: 'どういたしまして', roman: 'dou itashimashite', meaning: 'You are welcome' },
          { phrase: '大丈夫です', roman: 'daijoubu desu', meaning: 'It is okay / I am okay' }
        ]
      },
      {
        id: 'daily', title: '毎日の会話 · Daily conversation', subtitle: 'Ask for help and clarification',
        goal: 'Say yes or no and ask someone to repeat slowly.',
        grammarNote: '“もう一度” means “one more time”. “ゆっくり” means “slowly”.',
        sample: 'すみません。もう一度お願いします。', sampleRoman: 'Sumimasen. Mou ichido onegaishimasu.', sampleMeaning: 'Excuse me. One more time, please.',
        vocabulary: [
          { phrase: 'はい', roman: 'hai', meaning: 'Yes' },
          { phrase: 'いいえ', roman: 'iie', meaning: 'No' },
          { phrase: 'わかりません', roman: 'wakarimasen', meaning: 'I do not understand' },
          { phrase: 'もう一度お願いします', roman: 'mou ichido onegaishimasu', meaning: 'One more time, please' },
          { phrase: 'ゆっくり話してください', roman: 'yukkuri hanashite kudasai', meaning: 'Please speak slowly' }
        ]
      }
    ]
  }
];

@Component({
  selector: 'app-language-academy',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './language-academy-component.html',
  styleUrl: './language-academy-component.scss'
})
export class LanguageAcademyComponent implements OnDestroy {
  @Output() backToWorkspaces = new EventEmitter<void>();

  readonly courses = COURSES;
  view: AcademyView = 'catalog';
  selectedLanguage: LanguageId | null = null;
  activeLessonIndex = 0;

  completedLessons: Record<LanguageId, string[]> = {
    hindi: [], french: [], japanese: []
  };
  passedTests: Record<LanguageId, boolean> = {
    hindi: false, french: false, japanese: false
  };
  bestScores: Record<LanguageId, number> = {
    hindi: 0, french: 0, japanese: 0
  };

  mentorMessages: LanguageMentorTurn[] = [];
  mentorInput = '';
  mentorLoading = false;
  mentorError = '';
  certificateError = '';
  voiceError = '';
  isListening = false;
  isSpeaking = false;
  private recognition: SpeechRecognitionLike | null = null;
  private mentorRequestId = 0;

  quizQuestions: QuizQuestion[] = [];
  quizAnswers: Record<number, string> = {};
  quizScore = 0;
  quizSubmitted = false;

  constructor(
    private languageService: LanguageAcademyService,
    private cdr: ChangeDetectorRef
  ) {
    this.loadProgress();
  }

  ngOnDestroy(): void {
    this.mentorRequestId += 1;
    this.stopListening();
    this.stopSpeaking();
  }

  get course(): LanguageCourse | null {
    return this.courses.find(item => item.id === this.selectedLanguage) || null;
  }

  get activeLesson(): LanguageLesson | null {
    return this.course?.lessons[this.activeLessonIndex] || null;
  }

  get completedCount(): number {
    return this.selectedLanguage
      ? this.completedLessons[this.selectedLanguage].length
      : 0;
  }

  get courseProgress(): number {
    if (!this.course) return 0;
    return Math.round((this.completedCount / this.course.lessons.length) * 100);
  }

  get canTakeTest(): boolean {
    return !!this.course && this.completedCount === this.course.lessons.length;
  }

  get answeredCount(): number {
    return Object.keys(this.quizAnswers).length;
  }

  get allQuestionsAnswered(): boolean {
    return this.quizQuestions.length > 0 &&
      this.quizQuestions.every((_, index) => !!this.quizAnswers[index]);
  }

  get learnerName(): string {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const name = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      return name || 'Language Learner';
    } catch {
      return 'Language Learner';
    }
  }

  openCourse(languageId: LanguageId): void {
    this.mentorRequestId += 1;
    this.mentorLoading = false;
    this.certificateError = '';
    this.stopListening();
    this.stopSpeaking();
    this.selectedLanguage = languageId;
    this.view = 'course';
    this.mentorError = '';
    this.voiceError = '';
    this.mentorMessages = [];
  }

  openLesson(index: number): void {
    const course = this.course;
    if (!course || index < 0 || index >= course.lessons.length) return;
    if (!this.isLessonUnlocked(index)) return;
    this.stopListening();
    this.stopSpeaking();
    this.activeLessonIndex = index;
    this.view = 'lesson';
  }

  isLessonUnlocked(index: number): boolean {
    if (index === 0 || !this.selectedLanguage) return true;
    const previousId = this.course?.lessons[index - 1]?.id;
    return !!previousId && this.completedLessons[this.selectedLanguage].includes(previousId);
  }

  isLessonComplete(lessonId: string): boolean {
    return !!this.selectedLanguage &&
      this.completedLessons[this.selectedLanguage].includes(lessonId);
  }

  markLessonComplete(): void {
    const course = this.course;
    const lesson = this.activeLesson;
    if (!course || !lesson) return;
    const completed = this.completedLessons[course.id];
    if (!completed.includes(lesson.id)) {
      completed.push(lesson.id);
      this.saveProgress();
    }
    this.view = 'course';
  }

  openMentor(): void {
    if (!this.course) return;
    this.stopListening();
    this.view = 'mentor';
    if (!this.mentorMessages.length) {
      this.mentorMessages = [{
        role: 'assistant',
        content: `${this.course.greeting}\nI’m your friendly ${this.course.name} mentor. We can practise simple sentences, pronunciation and everyday conversations. What would you like to say?`
      }];
    }
  }

  sendMentorMessage(): void {
    const text = this.mentorInput.trim();
    const course = this.course;
    if (!text || !course || this.mentorLoading) return;

    this.mentorInput = '';
    this.mentorError = '';
    this.mentorMessages.push({ role: 'user', content: text });
    const history = this.mentorMessages.slice(-8);
    const requestId = ++this.mentorRequestId;
    const languageId = course.id;
    this.mentorLoading = true;

    this.languageService.mentor({
      language: course.id,
      level: 'beginner',
      lessonTitle: this.activeLesson?.title || 'Beginner conversation practice',
      conversation: history
    }).subscribe({
      next: response => {
        if (requestId !== this.mentorRequestId || this.selectedLanguage !== languageId) return;
        const reply = response?.reply?.trim();
        if (!reply) {
          this.mentorError = 'The tutor returned an empty answer. Please try again.';
        } else {
          this.mentorMessages.push({ role: 'assistant', content: reply });
          this.speak(reply);
        }
        this.mentorLoading = false;
        this.cdr.markForCheck();
      },
      error: error => {
        if (requestId !== this.mentorRequestId || this.selectedLanguage !== languageId) return;
        console.error('Language mentor request failed:', error);
        this.mentorError = error?.error?.message ||
          'Could not reach your Echoverse Nova mentor. Check the backend and try again.';
        this.mentorLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  startListening(): void {
    if (this.isListening) {
      this.stopListening();
      return;
    }

    const course = this.course;
    if (!course || typeof window === 'undefined') return;

    const browserWindow = window as any;
    const Recognition = browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition;
    if (!Recognition) {
      this.voiceError = 'Voice input is not available in this browser. You can still type to your mentor.';
      return;
    }

    this.voiceError = '';
    const recognition: SpeechRecognitionLike = new Recognition();
    recognition.lang = course.locale;
    recognition.continuous = false;
    recognition.interimResults = false;
    this.recognition = recognition;
    this.isListening = true;

    recognition.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        this.mentorInput = transcript;
        this.isListening = false;
        this.recognition = null;
        this.cdr.markForCheck();
        this.sendMentorMessage();
      }
    };

    recognition.onerror = (event: any) => {
      this.voiceError = event?.error === 'not-allowed'
        ? 'Microphone permission was blocked. Allow microphone access or type your answer.'
        : 'Voice input stopped. Please try again or type your answer.';
      this.isListening = false;
      this.recognition = null;
      this.cdr.markForCheck();
    };

    recognition.onend = () => {
      this.isListening = false;
      this.recognition = null;
      this.cdr.markForCheck();
    };

    try {
      recognition.start();
    } catch (error) {
      console.error('Could not start speech recognition:', error);
      this.isListening = false;
      this.recognition = null;
      this.voiceError = 'Could not start the microphone. Please try again.';
    }
  }

  stopListening(): void {
    if (!this.recognition) {
      this.isListening = false;
      return;
    }
    try {
      this.recognition.stop();
    } catch {
      this.recognition.abort();
    }
    this.recognition = null;
    this.isListening = false;
  }

  speak(text: string): void {
    const course = this.course;
    if (!course || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.voiceError = 'Spoken playback is not supported in this browser.';
      return;
    }
    this.stopSpeaking();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = course.locale;
    utterance.rate = 0.88;
    utterance.pitch = 1.04;
    utterance.onstart = () => {
      this.isSpeaking = true;
      this.cdr.markForCheck();
    };
    utterance.onend = () => {
      this.isSpeaking = false;
      this.cdr.markForCheck();
    };
    utterance.onerror = () => {
      this.isSpeaking = false;
      this.cdr.markForCheck();
    };
    window.speechSynthesis.speak(utterance);
  }

  stopSpeaking(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking = false;
  }

  startTest(): void {
    const course = this.course;
    if (!course || !this.canTakeTest) return;
    this.stopListening();
    this.stopSpeaking();
    const allVocabulary = course.lessons.flatMap(lesson => lesson.vocabulary);
    // Select ten evenly spaced phrases so every lesson contributes to the final test.
    const vocabulary = allVocabulary.filter((_, index) => index % 2 === 0);
    this.quizQuestions = vocabulary.map((item, index) => {
      const reverse = index % 2 === 1;
      const correct = reverse ? item.phrase : item.meaning;
      const otherItems = allVocabulary.filter(other => other.phrase !== item.phrase);
      const start = (index * 3) % otherItems.length;
      const distractors = [0, 1, 2].map(offset => {
        const other = otherItems[(start + offset) % otherItems.length];
        return reverse ? other.phrase : other.meaning;
      });
      const options = this.shuffle([correct, ...distractors]);
      return {
        prompt: reverse
          ? `How do you say “${item.meaning}” in ${course.name}?`
          : `What does “${item.phrase}” mean in English?`,
        options,
        answer: correct,
        explanation: `${item.phrase} (${item.roman}) means “${item.meaning}”.`
      };
    });
    this.quizAnswers = {};
    this.quizSubmitted = false;
    this.quizScore = 0;
    this.view = 'test';
  }

  chooseAnswer(questionIndex: number, answer: string): void {
    if (this.quizSubmitted) return;
    this.quizAnswers[questionIndex] = answer;
  }

  submitTest(): void {
    if (!this.course || !this.allQuestionsAnswered || this.quizSubmitted) return;
    const correctCount = this.quizQuestions.reduce(
      (count, question, index) => count + (this.quizAnswers[index] === question.answer ? 1 : 0),
      0
    );
    this.quizScore = Math.round((correctCount / this.quizQuestions.length) * 100);
    this.quizSubmitted = true;
    const languageId = this.course.id;
    this.bestScores[languageId] = Math.max(this.bestScores[languageId], this.quizScore);
    if (this.quizScore >= 70) {
      this.passedTests[languageId] = true;
    }
    this.saveProgress();
    this.view = 'result';
  }

  async downloadCertificate(): Promise<void> {
    const course = this.course;
    this.certificateError = '';
    if (!course || !this.passedTests[course.id]) return;

    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const learner = this.learnerName;
      const date = new Date().toLocaleDateString('en-IN', {
        day: '2-digit', month: 'long', year: 'numeric'
      });
      const certificateId = `LANG-${course.id.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-8)}`;

      pdf.setFillColor(250, 247, 255);
      pdf.rect(0, 0, 297, 210, 'F');
      pdf.setDrawColor(155, 128, 205);
      pdf.setLineWidth(1.6);
      pdf.roundedRect(10, 10, 277, 190, 5, 5, 'S');
      pdf.setDrawColor(220, 203, 239);
      pdf.setLineWidth(0.5);
      pdf.roundedRect(15, 15, 267, 180, 4, 4, 'S');
      pdf.setTextColor(111, 83, 157);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14);
      pdf.text('Echoverse Nova LANGUAGE ACADEMY', 148.5, 38, { align: 'center' });
      pdf.setFontSize(29);
      pdf.text('CERTIFICATE OF COMPLETION', 148.5, 62, { align: 'center' });
      pdf.setTextColor(91, 91, 110);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(14);
      pdf.text('This certificate is proudly presented to', 148.5, 83, { align: 'center' });
      pdf.setTextColor(49, 43, 70);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(25);
      pdf.text(learner, 148.5, 101, { align: 'center', maxWidth: 230 });
      pdf.setTextColor(91, 91, 110);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(13);
      pdf.text(`for completing the beginner ${course.name} learning course`, 148.5, 119, { align: 'center' });
      const certificateScore = Math.max(this.quizScore, this.bestScores[course.id]);
      pdf.text(`and passing the final assessment with ${certificateScore}%`, 148.5, 131, { align: 'center' });
      pdf.setTextColor(111, 83, 157);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(12);
      pdf.text(date, 148.5, 153, { align: 'center' });
      pdf.setTextColor(130, 126, 143);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.text(`Certificate ID: ${certificateId}`, 148.5, 169, { align: 'center' });
      pdf.text('A course-completion record issued by this learning application; not an accredited language qualification.', 148.5, 181, { align: 'center', maxWidth: 245 });
      pdf.save(`Echoverse Nova-Language-Academy-${course.id}-certificate.pdf`);
    } catch (error) {
      console.error('Certificate generation failed:', error);
      this.certificateError = 'Could not create the certificate. Make sure jspdf is installed (npm install jspdf).';
      this.cdr.markForCheck();
    }
  }

  backToCourse(): void {
    this.mentorRequestId += 1;
    this.mentorLoading = false;
    this.stopListening();
    this.stopSpeaking();
    this.view = 'course';
  }

  goBack(): void {
    this.mentorRequestId += 1;
    this.mentorLoading = false;
    this.stopListening();
    this.stopSpeaking();
    if (this.view === 'catalog') {
      this.backToWorkspaces.emit();
    } else if (this.view === 'course') {
      this.view = 'catalog';
      this.selectedLanguage = null;
    } else {
      this.view = 'course';
    }
  }

  private shuffle<T>(items: T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  private storageKey(): string {
    let userId = 'guest';
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      userId = String(user.id || user._id || 'guest');
    } catch {
      userId = 'guest';
    }
    return `ai-language-academy-progress-${userId}`;
  }

  private loadProgress(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey()) || '{}') as Partial<AcademyProgress>;
      for (const id of ['hindi', 'french', 'japanese'] as LanguageId[]) {
        this.completedLessons[id] = Array.isArray(saved.completedLessons?.[id])
          ? saved.completedLessons[id]!.filter(value => typeof value === 'string')
          : [];
        this.passedTests[id] = saved.passedTests?.[id] === true;
        this.bestScores[id] = Number(saved.bestScores?.[id]) || 0;
      }
    } catch (error) {
      console.warn('Could not load language learning progress:', error);
    }
  }

  private saveProgress(): void {
    if (typeof localStorage === 'undefined') return;
    const progress: AcademyProgress = {
      completedLessons: this.completedLessons,
      passedTests: this.passedTests,
      bestScores: this.bestScores
    };
    try {
      localStorage.setItem(this.storageKey(), JSON.stringify(progress));
    } catch (error) {
      console.warn('Could not save language learning progress:', error);
    }
  }
}
