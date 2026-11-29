import { Component, inject } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ContentFeedback, ContentService, Course } from '../../services/content.service';
import { Attempt, QuizService } from '../../services/quiz.service';

@Component({
  standalone: true, imports: [DatePipe, DecimalPipe, FormsModule],
  templateUrl: './results.component.html', styleUrls: ['./results.component.scss']
})
export class ResultsComponent {
  private readonly api = inject(QuizService);
  private readonly content = inject(ContentService);
  readonly feedback = new ContentFeedback();
  rows: Attempt[] = [];
  courses: Course[] = [];
  course = '';
  status = '';
  search = '';

  ngOnInit() { this.load(); }
  load() {
    return this.feedback.run(async () => {
      const [rows, courses] = await Promise.all([
        firstValueFrom(this.api.results(this.course, this.status)),
        firstValueFrom(this.content.courses())
      ]);
      this.rows = rows;
      this.courses = courses;
    });
  }
  get filtered() {
    const term = this.search.trim().toLowerCase();
    return this.rows.filter(row => row.studentName.toLowerCase().includes(term));
  }
  get stats() {
    const rows = this.filtered;
    const percentages = rows.flatMap(row => row.percentage === null ? [] : [row.percentage]);
    return {
      total: rows.length,
      passed: rows.filter(row => row.passed === true).length,
      average: percentages.length ? percentages.reduce((sum, value) => sum + value, 0) / percentages.length : null
    };
  }
}
