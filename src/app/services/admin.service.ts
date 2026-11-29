import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { apiBaseUrl } from '../../environments/environment';
import { Attempt } from './quiz.service';

export type Role = 'student' | 'instructor';
export interface Person { _id: string; name: string; email: string; role: Role; status: 'active' | 'suspended'; createdAt?: string }
export interface Profile {
  user: Person;
  courses?: { _id: string; title: string; status: string; enrollments: number }[];
  totalEnrollments?: number;
  enrollments?: { courseId: string; title: string; status: string; progress: { percent: number; completedLessons: number; totalLessons: number } | null }[];
  attempts?: Attempt[];
}
export interface Report {
  totals: Record<string, number>;
  recentCourses: {title: string; lessons: number; status: string}[];
  instructors: { _id: string; name: string; courses: number; enrollments: number }[];
  results: Attempt[];
  weeks: { label: string; count: number }[];
  categories: { label: string; count: number }[];
}
@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);
  private base = apiBaseUrl + '/admin';
  list(role: Role, search: string, status: string, page: number) {
    return this.http.get<{ items: Person[]; page: number; total: number; limit: number }>(this.base + '/users', { params: { role, search, status, page } });
  }
  profile(id: string) { return this.http.get<Profile>(this.base + '/users/' + encodeURIComponent(id)); }
  save(id: string, fields: Pick<Person, 'name' | 'email' | 'status'>) {
    return this.http.patch<{ user: Person }>(this.base + '/users/' + encodeURIComponent(id), fields);
  }
  dashboard() { return this.http.get<Report>(this.base + '/dashboard'); }
}
