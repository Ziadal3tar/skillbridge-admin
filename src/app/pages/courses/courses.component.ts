import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LessonsComponent } from '../lessons/lessons.component';
import { QuizzesComponent } from '../quizzes/quizzes.component';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ContentFeedback, ContentService, Course, CourseForm } from '../../services/content.service';

@Component({
  selector: 'app-courses', standalone: true, imports: [CommonModule, FormsModule, RouterLink, LessonsComponent, QuizzesComponent],
  templateUrl: './courses.component.html', styleUrl: './courses.component.scss'
})
export class CoursesComponent {
  readonly feedback = new ContentFeedback();
  private readonly api = inject(ContentService);
  courses: Course[] = [];
  readonly route = inject(ActivatedRoute);
  status = this.route.snapshot.queryParamMap.get('status') || '';
  panel = 'details';
  searchTerm = '';
  editing?: Course;
  form?: CourseForm;
  cover?: File;

  ngOnInit() { this.load(); }
  load() { return this.feedback.run(async () => { this.courses = await firstValueFrom(this.api.courses()); }); }
  get filteredCourses() {
    const term = this.searchTerm.trim().toLowerCase();
    return this.courses.filter(c => (!this.status || this.status === c.status) && [c.title, c.category].some(field => field?.toLowerCase().includes(term)));
  }
  open(course?: Course) {
    this.panel = 'details';
    this.editing = course;
    this.cover = undefined;
    this.feedback.error = this.feedback.message = '';
    this.form = { title: course?.title ?? '', description: course?.description ?? '', category: course?.category ?? '', status: course?.status ?? 'draft' };
  }
  save(form: CourseForm) {
    return this.feedback.run(async () => {
      const saved = await firstValueFrom(this.api.saveCourse(form, this.editing?._id));
      this.courses = this.editing ? this.courses.map(c => c._id === saved._id ? saved : c) : [saved, ...this.courses];
      this.form = undefined;
    }, 'Course saved.');
  }
  upload(file: File, course: Course) {
    return this.feedback.run(async () => {
      const asset = await firstValueFrom(this.api.upload(course._id, file));
      course.image = asset.image;
      this.cover = undefined;
    }, 'Cover saved.');
  }
}
