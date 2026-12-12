import { AuthService } from '../../services/auth.service';
import { Component, Input, inject } from '@angular/core';
import { QuizQuestionsComponent } from '../quiz-questions/quiz-questions.component';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ContentFeedback, ContentService, Course, Lesson } from '../../services/content.service';
import { QuizService } from '../../services/quiz.service';

@Component({
  selector:'app-quizzes', standalone: true, imports: [FormsModule, RouterLink, QuizQuestionsComponent],
  templateUrl: './quizzes.component.html', styleUrl: './quizzes.component.scss'
})
export class QuizzesComponent {
  readonly demo = inject(AuthService).user()?.publicDemo;
  private readonly api = inject(QuizService);
  private readonly content = inject(ContentService);
  private readonly router = inject(Router);
  readonly feedback = new ContentFeedback();
  rows: Awaited<ReturnType<typeof this.loadRows>> = [];
  courses: Course[] = [];
  lessons: Lesson[] = [];
  @Input() fixedCourse = '';
  selectedQuiz = '';
  search = '';
  form?: { title: string; courseId: string; lessonId: string; passPercent: number };

  private loadRows() { return firstValueFrom(this.api.list()); }
  ngOnInit() { this.load(); }
  load() {
    return this.feedback.run(async () => {
      [this.rows, this.courses] = await Promise.all([this.loadRows(), firstValueFrom(this.content.courses())]);
    });
  }
  get filtered() {
    const text = this.search.trim().toLowerCase();
    return this.rows.filter(row => (!this.fixedCourse || row.course?._id === this.fixedCourse) && [row.title, row.course?.title, row.lesson?.title].some(field => field?.toLowerCase().includes(text)));
  }
  open() {
    this.lessons = [];
    this.form = { title: '', courseId: '', lessonId: '', passPercent: 70 };
    if (this.fixedCourse) this.chooseCourse(this.fixedCourse);
  }
  chooseCourse(id: string) {
    if (!this.form) return;
    this.form.courseId = id;
    this.form.lessonId = '';
    this.lessons = [];
    if (id) void this.feedback.run(async () => { this.lessons = await firstValueFrom(this.content.lessons(id)); });
  }
  save(form: NonNullable<QuizzesComponent['form']>) {
    return this.feedback.run(async () => {
      const quiz = await firstValueFrom(this.api.create(form));
      this.form = undefined;
      if (this.fixedCourse) this.selectedQuiz = quiz._id;
      else void this.router.navigate(['/quizzes', quiz._id, 'questions']);
    });
  }
}
