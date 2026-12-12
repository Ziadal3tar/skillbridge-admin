import { AuthService } from '../../services/auth.service';
import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ContentFeedback, ContentService, Course, Lesson, LessonForm } from '../../services/content.service';

@Component({
  selector: 'app-lessons', standalone: true, imports: [CommonModule, FormsModule],
  templateUrl: './lessons.component.html', styleUrls: ['./lessons.component.scss']
})
export class LessonsComponent {
  readonly materialLimit = inject(AuthService).user()?.publicDemo ? 8 : 25;
  readonly feedback = new ContentFeedback();
  private readonly api = inject(ContentService);
  private readonly route = inject(ActivatedRoute);
  courses: Course[] = [];
  @Output() changed = new EventEmitter<void>();
  @Input() fixedCourse = '';
  courseId = '';
  lessons: Lesson[] = [];
  searchTerm = '';
  editing?: Lesson;
  form?: LessonForm;
  material?: File;

  ngOnInit() { this.load(); }
  load() {
    return this.feedback.run(async () => {
      this.courses = await firstValueFrom(this.api.courses());
      const requested = this.fixedCourse || this.courseId || this.route.snapshot.queryParamMap.get('course');
      this.courseId = this.courses.find(c => c._id === requested)?._id || this.courses[0]?._id || '';
      await this.refresh();
    });
  }
  private async refresh() {
    this.lessons = this.courseId ? await firstValueFrom(this.api.lessons(this.courseId)) : [];
  }
  select(course: string) {
    this.courseId = course;
    this.form = undefined;
    this.lessons = [];
    return this.feedback.run(() => this.refresh());
  }
  get filteredLessons() { return this.lessons.filter(l => l.title.toLowerCase().includes(this.searchTerm.trim().toLowerCase())); }
  open(lesson?: Lesson) {
    this.editing = lesson;
    this.material = undefined;
    this.feedback.error = this.feedback.message = '';
    this.form = { title: lesson?.title ?? '', summary: lesson?.summary ?? '', content: lesson?.content ?? '',
      position: lesson?.position ?? (Math.max(0, ...this.lessons.map(l => l.position || 1)) + 1), status: lesson?.status ?? 'draft' };
  }
  save(form: LessonForm) {
    return this.feedback.run(async () => {
      const saved = await firstValueFrom(this.api.saveLesson(this.courseId, form, this.editing?._id));
      const rows = this.editing ? this.lessons.map(l => l._id === saved._id ? saved : l) : [...this.lessons, saved];
      this.changed.emit();
      this.lessons = rows.sort((a, b) => a.position - b.position || a._id.localeCompare(b._id));
      this.form = undefined;
    }, 'Lesson saved.');
  }
  upload(file: File, lesson: Lesson) {
    return this.feedback.run(async () => {
      const asset = await firstValueFrom(this.api.upload(this.courseId, file, lesson._id));
      lesson.resourceUrl = asset.resourceUrl;
      this.material = undefined;
    }, 'Lesson material saved.');
  }
}
