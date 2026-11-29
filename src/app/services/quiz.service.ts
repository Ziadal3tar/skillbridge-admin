import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { apiBaseUrl } from '../../environments/environment';
import { Status } from './content.service';

interface Label { _id: string; title: string }
export interface Question {
  _id?: string; questionText: string; type: 'multiple' | 'truefalse'; choices: string[]; correctAnswer: string;
}
export interface Quiz {
  _id: string; __v?: number; title: string; course: string; lesson: string; passPercent: number;
  status: Status; questions: Question[];
}
type QuizRow = Omit<Quiz, 'course' | 'lesson' | 'questions'> & { course: Label | null; lesson: Label | null };
export interface Attempt {
  _id: string; courseId?: string; courseTitle: string; quizTitle: string; studentName: string;
  score: number; totalQuestions: number | null; percentage: number | null; passPercent: number | null;
  passed: boolean | null; takenAt?: string;
}

@Injectable({ providedIn: 'root' })
export class QuizService {
  private readonly http = inject(HttpClient);
  private readonly url = apiBaseUrl + '/quizzes/manage';
  list() { return this.http.get<QuizRow[]>(this.url); }
  get(id: string) { return this.http.get<Quiz>(this.url + '/' + encodeURIComponent(id)); }
  create(form: { title: string; courseId: string; lessonId: string; passPercent: number }) {
    return this.http.post<Quiz>(this.url, form);
  }
  save(quiz: Quiz, fields: Partial<Pick<Quiz, 'title' | 'passPercent' | 'status' | 'questions'>>) {
    return this.http.patch<Quiz>(this.url + '/' + quiz._id, { ...fields, version: quiz.__v ?? 0 });
  }
  results(course: string, status: string) {
    let params = new HttpParams();
    if (course) params = params.set('courseId', course);
    if (status) params = params.set('status', status);
    return this.http.get<Attempt[]>(apiBaseUrl + '/results/manage', { params });
  }
}
