import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import type { OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { jsPDF } from 'jspdf';
import { CareerService } from '../services/career.service';
import type {
  CareerCompany,
  CareerMcq,
  CareerRole,
  MockInterviewEvaluation,
  MockInterviewTurn
} from '../services/career.service';

type CareerTool = 'resume' | 'interview-prep' | 'python-course' | 'mock-interview';
type AnswerKey = 'A' | 'B' | 'C' | 'D';

interface PythonLesson {
  title: string;
  subtitle: string;
  explanation: string;
  code: string;
  takeaways: string[];
}

interface PythonQuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

@Component({
  selector: 'app-career-workspace',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './career-workspace.html',
  styleUrl: './career-workspace.scss'
})
export class CareerWorkspace implements OnDestroy {
  activeTool: CareerTool | null = null;
  errorMessage = '';
  successMessage = '';

  readonly companies: CareerCompany[] = [
    'Infosys', 'TCS', 'Wipro', 'Cognizant (CTS)', 'LTIMindtree (LTM)', 'Capgemini'
  ];
  readonly roles: CareerRole[] = [
    'Software Developer', 'Frontend Developer', 'Java Developer',
    'Python Developer', 'QA / Manual Tester', 'Automation Tester', 'Data Analyst'
  ];
  readonly answerKeys: AnswerKey[] = ['A', 'B', 'C', 'D'];

  // ---------------- Resume builder ----------------
  resume = {
    fullName: '', email: '', phone: '', city: '', linkedin: '', github: '',
    headline: 'Entry-level software professional', summary: '',
    degree: '', branch: '', college: '', graduationYear: '', cgpa: '',
    skills: '', projects: '', hasExperience: false, experienceCompany: '',
    experienceRole: '', experienceDuration: '', experienceDetails: '',
    hasInternship: false, internshipCompany: '', internshipRole: '',
    internshipDuration: '', internshipDetails: '', certifications: ''
  };

  // ---------------- MNC interview preparation ----------------
  selectedCompany: CareerCompany = 'Infosys';
  selectedRole: CareerRole = 'Software Developer';
  selectedLevel: 'beginner' | 'intermediate' = 'beginner';
  isGeneratingQuestions = false;
  interviewQuestions: CareerMcq[] = [];
  mcqIndex = 0;
  selectedMcqAnswer: AnswerKey | null = null;
  mcqAnswerChecked = false;
  mcqScore = 0;
  mcqFinished = false;

  get currentMcq(): CareerMcq | null {
    return this.interviewQuestions[this.mcqIndex] || null;
  }

  // ---------------- Python course ----------------
  readonly pythonLessons: PythonLesson[] = [
    {
      title: 'Meet Python', subtitle: 'Your first program',
      explanation: 'Python is a beginner-friendly programming language. A program is a set of instructions that the computer follows. The print() function displays information on the screen.',
      code: 'print("Hello, world!")\nprint("I am learning Python")',
      takeaways: ['Python statements are read from top to bottom.', 'Use print() to display text or values.', 'Text values are written inside quotes.']
    },
    {
      title: 'Variables & data types', subtitle: 'Store information',
      explanation: 'A variable is a named place to store a value. Python works with common types such as str (text), int (whole numbers), float (decimal numbers) and bool (True or False).',
      code: 'name = "Asha"\nage = 20\nheight = 5.4\nis_student = True\n\nprint(name, age)',
      takeaways: ['Use = to assign a value.', 'Python infers the value type automatically.', 'Variable names should be meaningful.']
    },
    {
      title: 'Operators & decisions', subtitle: 'Make your program choose',
      explanation: 'Operators perform calculations and comparisons. An if/elif/else block runs different code depending on whether a condition is true. Indentation is important in Python.',
      code: 'marks = 72\n\nif marks >= 40:\n    print("Pass")\nelse:\n    print("Try again")',
      takeaways: ['== checks equality; = assigns a value.', 'Use >=, <=, > and < to compare values.', 'Indent the statements inside if and else blocks.']
    },
    {
      title: 'Loops', subtitle: 'Repeat tasks',
      explanation: 'A for loop repeats an action for each item in a sequence. range(5) produces the numbers 0 to 4. A while loop repeats as long as its condition remains true.',
      code: 'for number in range(5):\n    print(number)\n\n# Output: 0 1 2 3 4',
      takeaways: ['Use for when iterating through a sequence.', 'range(5) starts at 0 and stops before 5.', 'Avoid infinite while loops by updating the condition.']
    },
    {
      title: 'Functions', subtitle: 'Write reusable instructions',
      explanation: 'A function groups instructions under a name. Define one with def, pass information through parameters, and use return when you want to send a result back.',
      code: 'def add(first, second):\n    return first + second\n\nresult = add(5, 3)\nprint(result)  # 8',
      takeaways: ['def starts a function definition.', 'Parameters receive input values.', 'return sends a result back to the caller.']
    },
    {
      title: 'Lists & dictionaries', subtitle: 'Work with collections',
      explanation: 'A list stores an ordered collection of values and uses zero-based indexes. A dictionary stores key/value pairs, making it useful for labelled information.',
      code: 'skills = ["Python", "SQL", "HTML"]\nprint(skills[0])\n\nstudent = {"name": "Asha", "age": 20}\nprint(student["name"])',
      takeaways: ['Lists use square brackets and indexes.', 'The first list index is 0.', 'Dictionaries use keys to look up values.']
    }
  ];

  readonly pythonQuiz: PythonQuizQuestion[] = [
    { question: 'Which function displays text in Python?', options: ['echo()', 'print()', 'show()', 'writeLine()'], answer: 1, explanation: 'print() displays text and values in the output.' },
    { question: 'Which data type is used for a whole number?', options: ['str', 'float', 'int', 'bool'], answer: 2, explanation: 'int represents integers such as 10 or -3.' },
    { question: 'What is the result of 5 // 2?', options: ['2', '2.5', '3', '1'], answer: 0, explanation: '// performs floor division, so the result is 2.' },
    { question: 'Which keyword starts a conditional block?', options: ['when', 'if', 'case', 'check'], answer: 1, explanation: 'The if keyword runs a block when its condition is true.' },
    { question: 'What values are produced by range(3)?', options: ['1, 2, 3', '0, 1, 2', '0, 1, 2, 3', '3 only'], answer: 1, explanation: 'range(3) starts at zero and stops before three.' },
    { question: 'Which keyword defines a function?', options: ['function', 'fun', 'def', 'method'], answer: 2, explanation: 'Python function definitions begin with def.' },
    { question: 'What is the first index of a list?', options: ['0', '1', '-1', 'Depends on the list'], answer: 0, explanation: 'Python lists use zero-based indexing.' },
    { question: 'Which brackets are used to create a list?', options: ['{}', '()', '[]', '<>'], answer: 2, explanation: 'Square brackets create a list.' },
    { question: 'How do you access the value for key "name" in a dictionary called user?', options: ['user.name', 'user["name"]', 'user(name)', 'user->name'], answer: 1, explanation: 'Use the key inside square brackets.' },
    { question: 'Which statement sends a value back from a function?', options: ['break', 'print', 'return', 'pass'], answer: 2, explanation: 'return sends a result to the code that called the function.' }
  ];
  pythonLessonIndex = 0;
  completedPythonLessons: number[] = [];
  pythonQuizIndex = 0;
  pythonQuizStarted = false;
  selectedPythonAnswer: number | null = null;
  pythonAnswerChecked = false;
  pythonScore = 0;
  pythonPassed = false;
  pythonQuizFinished = false;
  pythonLearnerName = '';

  get currentPythonLesson(): PythonLesson {
    return this.pythonLessons[this.pythonLessonIndex];
  }

  get currentPythonQuestion(): PythonQuizQuestion {
    return this.pythonQuiz[this.pythonQuizIndex];
  }

  get pythonProgressPercent(): number {
    return Math.round((this.completedPythonLessons.length / this.pythonLessons.length) * 100);
  }

  // ---------------- Echoverse Nova mock interview ----------------
  mockCompany = 'General practice';
  mockRole = 'Software Developer';
  mockJobDescription = '';
  mockResumeFile: File | null = null;
  mockPrivacyConsent = false;
  mockResumeText = '';
  mockQuestion = '';
  mockQuestionNumber = 0;
  mockAnswer = '';
  mockHistory: MockInterviewTurn[] = [];
  mockSecondsRemaining = 600;
  mockInterviewStarted = false;
  mockInterviewLoading = false;
  mockEvaluationLoading = false;
  mockEvaluation: MockInterviewEvaluation | null = null;
  isListening = false;
  private recognition: any = null;
  private mockTimer: ReturnType<typeof setInterval> | null = null;

  constructor(private careerService: CareerService) {}

  openTool(tool: CareerTool): void {
    this.resetMessages();
    this.activeTool = tool;
    if (tool === 'interview-prep') {
      this.resetMcqQuiz();
    }
    if (tool === 'python-course') {
      this.resetPythonCourse();
    }
    if (tool === 'mock-interview') {
      this.restartMockInterview();
      this.mockPrivacyConsent = false;
    }
  }

  goHome(): void {
    this.stopMockInterviewResources();
    this.mockInterviewStarted = false;
    this.mockInterviewLoading = false;
    this.mockEvaluationLoading = false;
    this.activeTool = null;
    this.resetMessages();
  }

  ngOnDestroy(): void {
    this.stopMockInterviewResources();
  }

  private resetMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  // ================= Resume PDF =================
  generateResumePdf(): void {
    this.resetMessages();
    const r = this.resume;
    if (!r.fullName.trim() || !r.email.trim() || !r.phone.trim() || !r.college.trim() || !r.degree.trim()) {
      this.errorMessage = 'Please complete your name, email, phone, degree and college before creating your resume.';
      return;
    }

    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const left = 17;
    const right = pageWidth - 17;
    let y = 19;

    const ensureSpace = (height: number): void => {
      if (y + height > pageHeight - 17) {
        pdf.addPage();
        y = 18;
      }
    };
    const addParagraph = (text: string, fontSize = 9, color: [number, number, number] = [58, 65, 80]): void => {
      if (!text.trim()) return;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(fontSize);
      pdf.setTextColor(...color);
      const lines = pdf.splitTextToSize(text.trim(), right - left);
      ensureSpace(lines.length * 4.6 + 2);
      pdf.text(lines, left, y);
      y += lines.length * 4.6 + 2;
    };
    const addSection = (heading: string): void => {
      ensureSpace(13);
      y += 3;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(67, 77, 144);
      pdf.text(heading.toUpperCase(), left, y);
      y += 2;
      pdf.setDrawColor(222, 225, 239);
      pdf.line(left, y, right, y);
      y += 6;
    };

    pdf.setFillColor(35, 42, 78);
    pdf.rect(0, 0, pageWidth, 43, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(22);
    pdf.setTextColor(255, 255, 255);
    pdf.text(r.fullName.trim(), left, 19);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(220, 225, 247);
    pdf.text(r.headline.trim() || 'Entry-level professional', left, 27);
    const contacts = [r.email, r.phone, r.city, r.linkedin, r.github].filter(Boolean).join('  |  ');
    const contactLines = pdf.splitTextToSize(contacts, right - left);
    pdf.setFontSize(8);
    pdf.text(contactLines, left, 35);
    y = 53;

    if (r.summary.trim()) {
      addSection('Professional summary');
      addParagraph(r.summary, 9.5);
    }

    addSection('Education');
    addParagraph(`${r.degree}${r.branch ? ` - ${r.branch}` : ''}`);
    addParagraph(r.college);
    addParagraph([r.graduationYear ? `Graduation: ${r.graduationYear}` : '', r.cgpa ? `CGPA / Percentage: ${r.cgpa}` : ''].filter(Boolean).join('  | '));

    if (r.hasExperience && (r.experienceCompany || r.experienceRole || r.experienceDetails)) {
      addSection('Work experience');
      addParagraph([r.experienceRole, r.experienceCompany, r.experienceDuration].filter(Boolean).join('  | '), 9.5, [35, 42, 78]);
      addParagraph(r.experienceDetails);
    }

    if (r.hasInternship && (r.internshipCompany || r.internshipRole || r.internshipDetails)) {
      addSection('Internships');
      addParagraph([r.internshipRole, r.internshipCompany, r.internshipDuration].filter(Boolean).join('  | '), 9.5, [35, 42, 78]);
      addParagraph(r.internshipDetails);
    }

    if (r.skills.trim()) {
      addSection('Technical skills');
      addParagraph(r.skills.split(',').map(item => item.trim()).filter(Boolean).join('  •  '));
    }
    if (r.projects.trim()) {
      addSection('Projects');
      addParagraph(r.projects.replace(/\s*;\s*/g, '\n'));
    }
    if (r.certifications.trim()) {
      addSection('Certifications');
      addParagraph(r.certifications.replace(/\s*;\s*/g, '\n'));
    }

    pdf.setProperties({ title: `${r.fullName} - Resume`, subject: 'Career resume' });
    const safeName = r.fullName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'resume';
    pdf.save(`${safeName}_resume.pdf`);
    this.successMessage = 'Your resume PDF has been created and downloaded.';
  }

  // ================= Interview MCQ =================
  generateInterviewQuestions(): void {
    this.resetMessages();
    this.isGeneratingQuestions = true;
    this.resetMcqQuiz();
    this.careerService.generateInterviewQuestions({
      company: this.selectedCompany,
      role: this.selectedRole,
      level: this.selectedLevel
    }).subscribe({
      next: response => {
        if (!Array.isArray(response.questions) || response.questions.length !== 10) {
          this.errorMessage = 'The question set was incomplete. Please generate it again.';
        } else {
          this.interviewQuestions = response.questions;
        }
        this.isGeneratingQuestions = false;
      },
      error: error => {
        this.errorMessage = error?.error?.message || 'Could not create the interview practice set. Please try again.';
        this.isGeneratingQuestions = false;
      }
    });
  }

  selectMcqAnswer(answer: AnswerKey): void {
    if (!this.mcqAnswerChecked) this.selectedMcqAnswer = answer;
  }

  checkMcqAnswer(): void {
    if (!this.currentMcq || !this.selectedMcqAnswer || this.mcqAnswerChecked) return;
    this.mcqAnswerChecked = true;
    if (this.selectedMcqAnswer === this.currentMcq.correctAnswer) this.mcqScore += 1;
  }

  nextMcqQuestion(): void {
    if (!this.mcqAnswerChecked) return;
    if (this.mcqIndex >= this.interviewQuestions.length - 1) {
      this.mcqFinished = true;
      return;
    }
    this.mcqIndex += 1;
    this.selectedMcqAnswer = null;
    this.mcqAnswerChecked = false;
  }

  resetMcqQuiz(): void {
    this.interviewQuestions = [];
    this.mcqIndex = 0;
    this.selectedMcqAnswer = null;
    this.mcqAnswerChecked = false;
    this.mcqScore = 0;
    this.mcqFinished = false;
  }

  get mcqScorePercent(): number {
    return this.interviewQuestions.length ? Math.round((this.mcqScore / this.interviewQuestions.length) * 100) : 0;
  }

  // ================= Python course =================
  resetPythonCourse(): void {
    this.pythonLessonIndex = 0;
    this.completedPythonLessons = [];
    this.pythonQuizIndex = 0;
    this.pythonQuizStarted = false;
    this.selectedPythonAnswer = null;
    this.pythonAnswerChecked = false;
    this.pythonScore = 0;
    this.pythonPassed = false;
    this.pythonQuizFinished = false;
  }

  markPythonLessonComplete(): void {
    if (!this.completedPythonLessons.includes(this.pythonLessonIndex)) {
      this.completedPythonLessons = [...this.completedPythonLessons, this.pythonLessonIndex];
    }
    if (this.pythonLessonIndex < this.pythonLessons.length - 1) {
      this.pythonLessonIndex += 1;
    }
  }

  openPythonQuiz(): void {
    if (this.completedPythonLessons.length !== this.pythonLessons.length) return;
    this.pythonQuizStarted = true;
    this.pythonQuizIndex = 0;
    this.selectedPythonAnswer = null;
    this.pythonAnswerChecked = false;
    this.pythonScore = 0;
    this.pythonQuizFinished = false;
  }

  selectPythonAnswer(index: number): void {
    if (!this.pythonAnswerChecked) this.selectedPythonAnswer = index;
  }

  checkPythonAnswer(): void {
    if (this.selectedPythonAnswer === null || this.pythonAnswerChecked) return;
    this.pythonAnswerChecked = true;
    if (this.selectedPythonAnswer === this.currentPythonQuestion.answer) this.pythonScore += 1;
  }

  nextPythonQuestion(): void {
    if (!this.pythonAnswerChecked) return;
    if (this.pythonQuizIndex < this.pythonQuiz.length - 1) {
      this.pythonQuizIndex += 1;
      this.selectedPythonAnswer = null;
      this.pythonAnswerChecked = false;
      return;
    }
    this.pythonQuizFinished = true;
    this.pythonPassed = this.pythonScore / this.pythonQuiz.length >= 0.7;
  }

  downloadPythonCertificate(): void {
    if (!this.pythonPassed) return;
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const width = pdf.internal.pageSize.getWidth();
    const height = pdf.internal.pageSize.getHeight();
    pdf.setFillColor(250, 249, 255);
    pdf.rect(0, 0, width, height, 'F');
    pdf.setDrawColor(104, 91, 190);
    pdf.setLineWidth(1.2);
    pdf.rect(10, 10, width - 20, height - 20);
    pdf.setDrawColor(208, 202, 239);
    pdf.setLineWidth(0.4);
    pdf.rect(14, 14, width - 28, height - 28);
    pdf.setTextColor(87, 76, 159);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.text('CAREER LEARNING ACADEMY', width / 2, 35, { align: 'center' });
    pdf.setTextColor(35, 42, 78);
    pdf.setFontSize(29);
    pdf.text('Certificate of Completion', width / 2, 61, { align: 'center' });
    pdf.setTextColor(100, 108, 126);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(13);
    pdf.text('This certificate is proudly presented to', width / 2, 82, { align: 'center' });
    pdf.setTextColor(44, 52, 91);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(23);
    const learnerName = this.pythonLearnerName.trim() || this.resume.fullName.trim() || 'Learner';
    pdf.text(learnerName, width / 2, 100, { align: 'center' });
    pdf.setDrawColor(174, 165, 222);
    pdf.line(70, 105, width - 70, 105);
    pdf.setTextColor(100, 108, 126);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(12);
    pdf.text('for successfully completing the beginner course', width / 2, 120, { align: 'center' });
    pdf.setTextColor(87, 76, 159);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(20);
    pdf.text('Python Foundations', width / 2, 134, { align: 'center' });
    pdf.setTextColor(70, 78, 96);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(11);
    pdf.text(`Final assessment: ${this.pythonScore}/${this.pythonQuiz.length} (${this.pythonScore * 10}%)`, width / 2, 148, { align: 'center' });
    pdf.text(`Completed on ${new Date().toLocaleDateString('en-IN')}`, width / 2, 160, { align: 'center' });
    pdf.setFontSize(9);
    pdf.text('Issued by Career Learning Academy · Echoverse Nova Chat learning workspace', width / 2, 184, { align: 'center' });
    pdf.save('python-foundations-certificate.pdf');
  }

  // ================= Mock interview =================
  onMockResumeSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    this.mockResumeFile = file;
    this.errorMessage = '';
    if (file && !/\.(pdf|txt)$/i.test(file.name)) {
      this.mockResumeFile = null;
      this.errorMessage = 'Please upload a PDF or TXT resume.';
      input.value = '';
    } else if (file && file.size > 5 * 1024 * 1024) {
      this.mockResumeFile = null;
      this.errorMessage = 'The resume must be 5 MB or smaller.';
      input.value = '';
    }
  }

  beginMockInterview(): void {
    this.resetMessages();
    if (!this.mockResumeFile || this.mockJobDescription.trim().length < 40 || !this.mockPrivacyConsent) {
      this.errorMessage = !this.mockPrivacyConsent
        ? 'Please confirm that you understand your resume and job description will be sent to Groq for this interview.'
        : 'Upload your PDF/TXT resume and add a job description of at least 40 characters.';
      return;
    }
    this.mockInterviewLoading = true;
    this.careerService.prepareMockInterview(
      this.mockResumeFile,
      this.mockJobDescription,
      this.mockCompany,
      this.mockRole
    ).subscribe({
      next: response => {
        if (this.activeTool !== 'mock-interview') return;
        this.mockResumeText = response.resumeText;
        this.mockQuestion = response.firstQuestion || 'Tell me about yourself.';
        this.mockQuestionNumber = 1;
        this.mockHistory = [];
        this.mockAnswer = '';
        this.mockSecondsRemaining = 600;
        this.mockEvaluation = null;
        this.mockInterviewStarted = true;
        this.mockInterviewLoading = false;
        this.startMockTimer();
        this.speakMockQuestion();
      },
      error: error => {
        if (this.activeTool !== 'mock-interview') return;
        this.errorMessage = error?.error?.message || 'Could not read the resume or start the interview.';
        this.mockInterviewLoading = false;
      }
    });
  }

  private startMockTimer(): void {
    this.clearMockTimer();
    this.mockTimer = setInterval(() => {
      this.mockSecondsRemaining = Math.max(0, this.mockSecondsRemaining - 1);
      if (this.mockSecondsRemaining === 0) {
        this.stopListening();
        this.finishMockInterview(true);
      }
    }, 1000);
  }

  get mockTimeDisplay(): string {
    const minutes = Math.floor(this.mockSecondsRemaining / 60).toString().padStart(2, '0');
    const seconds = (this.mockSecondsRemaining % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  speakMockQuestion(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !this.mockQuestion) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(this.mockQuestion);
    utterance.lang = 'en-IN';
    utterance.rate = 0.96;
    window.speechSynthesis.speak(utterance);
  }

  startListening(): void {
    this.resetMessages();
    const w = window as any;
    const SpeechRecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      this.errorMessage = 'Speech recognition is not available in this browser. You can type your answer instead.';
      return;
    }
    this.stopListening();
    this.recognition = new SpeechRecognitionCtor();
    this.recognition.lang = 'en-IN';
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results || [])
        .map((result: any) => result?.[0]?.transcript || '')
        .join(' ')
        .trim();
      if (transcript) this.mockAnswer = [this.mockAnswer, transcript].filter(Boolean).join(' ').trim();
    };
    this.recognition.onerror = (event: any) => {
      this.isListening = false;
      if (event?.error !== 'no-speech' && event?.error !== 'aborted') {
        this.errorMessage = 'Microphone recognition stopped. You can type your answer or try again.';
      }
    };
    this.recognition.onend = () => { this.isListening = false; };
    try {
      this.recognition.start();
      this.isListening = true;
    } catch {
      this.isListening = false;
      this.errorMessage = 'Could not start the microphone. Check browser microphone permission.';
    }
  }

  stopListening(): void {
    if (this.recognition) {
      try { this.recognition.stop(); } catch { /* already stopped */ }
      this.recognition = null;
    }
    this.isListening = false;
  }

  submitMockAnswer(): void {
    if (this.mockInterviewLoading || !this.mockInterviewStarted) return;
    const answer = this.mockAnswer.trim();
    if (!answer) {
      this.errorMessage = 'Please speak or type an answer before continuing.';
      return;
    }
    this.stopListening();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    this.errorMessage = '';
    this.mockHistory = [...this.mockHistory, { question: this.mockQuestion, answer }];
    this.mockAnswer = '';

    if (this.mockHistory.length >= 10 || this.mockSecondsRemaining <= 0) {
      this.finishMockInterview();
      return;
    }

    this.mockInterviewLoading = true;
    this.careerService.getNextMockQuestion({
      resumeText: this.mockResumeText,
      jobDescription: this.mockJobDescription,
      company: this.mockCompany,
      role: this.mockRole,
      questionNumber: this.mockHistory.length + 1,
      history: this.mockHistory
    }).subscribe({
      next: response => {
        if (!this.mockInterviewStarted || this.activeTool !== 'mock-interview') return;
        this.mockQuestion = response.question;
        this.mockQuestionNumber = this.mockHistory.length + 1;
        this.mockInterviewLoading = false;
        this.speakMockQuestion();
      },
      error: error => {
        if (!this.mockInterviewStarted || this.activeTool !== 'mock-interview') return;
        this.mockHistory = this.mockHistory.slice(0, -1);
        this.mockAnswer = answer;
        this.mockQuestionNumber = this.mockHistory.length + 1;
        this.mockInterviewLoading = false;
        this.errorMessage = error?.error?.message || 'Could not generate the next question. Your answer has been restored; please try again.';
      }
    });
  }

  finishMockInterview(includeCurrentAnswer = false): void {
    if (!this.mockInterviewStarted || this.mockEvaluationLoading) return;
    if (includeCurrentAnswer && this.mockAnswer.trim()) {
      this.mockHistory = [...this.mockHistory, { question: this.mockQuestion, answer: this.mockAnswer.trim() }];
      this.mockAnswer = '';
    }
    this.stopMockInterviewResources();
    this.mockInterviewStarted = false;
    if (!this.mockHistory.length) {
      this.errorMessage = 'No answers were submitted, so there is no interview report to generate.';
      return;
    }
    this.mockEvaluationLoading = true;
    this.careerService.evaluateMockInterview({
      resumeText: this.mockResumeText,
      jobDescription: this.mockJobDescription,
      company: this.mockCompany,
      role: this.mockRole,
      history: this.mockHistory
    }).subscribe({
      next: evaluation => {
        this.mockEvaluation = evaluation;
        this.mockEvaluationLoading = false;
      },
      error: error => {
        this.mockEvaluationLoading = false;
        this.errorMessage = error?.error?.message || 'Could not prepare the interview feedback. Please try again.';
      }
    });
  }

  private clearMockTimer(): void {
    if (this.mockTimer) {
      clearInterval(this.mockTimer);
      this.mockTimer = null;
    }
  }

  private stopMockInterviewResources(): void {
    this.clearMockTimer();
    this.stopListening();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  restartMockInterview(): void {
    this.stopMockInterviewResources();
    this.mockInterviewStarted = false;
    this.mockInterviewLoading = false;
    this.mockEvaluationLoading = false;
    this.mockEvaluation = null;
    this.mockHistory = [];
    this.mockQuestion = '';
    this.mockQuestionNumber = 0;
    this.mockSecondsRemaining = 600;
    this.mockAnswer = '';
    this.resetMessages();
  }
}
