import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { ContentFeedback, Status } from '../../services/content.service';
import { Question, Quiz, QuizService } from '../../services/quiz.service';

@Component({
  selector: 'app-quiz-questions', standalone: true, imports: [FormsModule, RouterLink],
  templateUrl: './quiz-questions.component.html', styleUrls: ['./quiz-questions.component.scss']
})
export class QuizQuestionsComponent {
  private readonly api = inject(QuizService);
  private readonly route = inject(ActivatedRoute);
  readonly feedback = new ContentFeedback();
  @Input() quizId = '';
  @Output() closed = new EventEmitter<void>();
  quiz?: Quiz;
  draft?: Question;
  title = '';
  passPercent = 70;
  search = '';
  typeFilter = '';

  ngOnInit() { this.load(); }
  load() {
    return this.feedback.run(async () => {
      this.quiz = await firstValueFrom(this.api.get(this.quizId || this.route.snapshot.paramMap.get('id') || ''));
      this.title = this.quiz.title;
      this.passPercent = this.quiz.passPercent;
      this.draft = undefined;
    });
  }
  get filtered() {
    return (this.quiz?.questions ?? []).filter(row => (!this.typeFilter || row.type === this.typeFilter) &&
      row.questionText.toLowerCase().includes(this.search.trim().toLowerCase()));
  }
  edit(question?: Question) {
    this.draft = question ? { ...question, choices: [...question.choices] } :
      { questionText: '', type: 'multiple', choices: ['', '', '', ''], correctAnswer: '' };
  }
  changeType(question: Question, type: Question['type']) {
    question.type = type;
    question.choices = type === 'truefalse' ? ['True', 'False'] : ['', '', '', ''];
    question.correctAnswer = '';
  }
  saveQuestion(quiz: Quiz, question: Question) {
    const value = { ...question, choices: question.choices.map(choice => choice.trim()).filter(Boolean) };
    const questions = value._id ? quiz.questions.map(row => row._id === value._id ? value : row) : [...quiz.questions, value];
    return this.persist(quiz, { questions }, 'Question saved.');
  }
  remove(quiz: Quiz, id?: string) {
    if (id && window.confirm('Remove this question from the quiz?')) {
      void this.persist(quiz, { questions: quiz.questions.filter(row => row._id !== id) }, 'Question removed.');
    }
  }
  saveSettings(quiz: Quiz) { return this.persist(quiz, { title: this.title, passPercent: this.passPercent }, 'Quiz settings saved.'); }
  setStatus(quiz: Quiz, status: Status) {
    return this.persist(quiz, { status }, status === 'published' ? 'Quiz published.' : 'Quiz archived.');
  }
  private persist(quiz: Quiz, fields: Parameters<QuizService['save']>[1], message: string) {
    return this.feedback.run(async () => {
      this.quiz = await firstValueFrom(this.api.save(quiz, fields));
      if (fields.questions) this.draft = undefined;
    }, message);
  }
  exportToExcel() {
    const sheet = XLSX.utils.json_to_sheet(this.filtered.map(q => ({
      Question: q.questionText, Type: q.type, Choices: q.choices.join(' | '), 'Correct answer': q.correctAnswer
    })));
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Questions');
    saveAs(new Blob([XLSX.write(book, { bookType: 'xlsx', type: 'array' })]), 'quiz-questions.xlsx');
  }
}
