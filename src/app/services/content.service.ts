import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { apiBaseUrl } from '../../environments/environment';

export type Status = 'draft' | 'published' | 'archived';
export interface Course { _id: string; title: string; description?: string; category: string; status: Status; image?: string; level?: string; minutes?: number; outcome?: string; preview?: string; createdAt: string }
export interface Lesson { _id: string; title: string; summary?: string; content?: string; course: string; position: number; status: Status; resourceUrl?: string }
export type CourseForm = Pick<Course, 'title' | 'category' | 'description' | 'status' | 'level' | 'minutes' | 'outcome' | 'preview'>;
export type LessonForm = Pick<Lesson, 'title' | 'summary' | 'content' | 'position' | 'status'>;

@Injectable({ providedIn: 'root' })
export class ContentService {
  private readonly http = inject(HttpClient);
  private readonly coursesUrl = apiBaseUrl + '/courses';
  private readonly lessonsUrl = apiBaseUrl + '/lessons/manage/';

  courses() { return this.http.get<Course[]>(this.coursesUrl + '/manage'); }
  lessons(course: string) { return this.http.get<Lesson[]>(this.lessonsUrl + course); }
  saveCourse(form: CourseForm, id?: string) {
    return id ? this.http.patch<Course>(this.coursesUrl + '/' + id, form) : this.http.post<Course>(this.coursesUrl, form);
  }
  saveLesson(course: string, form: LessonForm, id?: string) {
    const url = this.lessonsUrl + course;
    return id ? this.http.patch<Lesson>(url + '/' + id, form)
      : this.http.post<{ lesson: Lesson }>(url, form).pipe(map(result => result.lesson));
  }
  upload(course: string, file: File, lesson?: string) {
    const body = new FormData();
    body.append('file', file);
    const url = lesson ? this.lessonsUrl + course + '/' + lesson + '/material' : this.coursesUrl + '/' + course + '/cover';
    return this.http.post<{ image?: string; resourceUrl?: string }>(url, body);
  }
}

// Each management page owns its pending request and feedback.
export class ContentFeedback {
  busy = false;
  message = '';
  error = '';
  async run(action: () => Promise<void>, success = '') {
    if (this.busy) return;
    this.busy = true;
    this.message = this.error = '';
    try {
      await action();
      this.message = success;
    } catch (err) {
      const response = err as { error?: { message?: string } };
      this.error = response.error?.message || 'Unable to reach SkillBridge. Please try again.';
    } finally {
      this.busy = false;
    }
  }
}
