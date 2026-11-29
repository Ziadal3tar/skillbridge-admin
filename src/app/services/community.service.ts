import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { apiBaseUrl } from '../../environments/environment';

export interface EventForm {
  title: string; description: string; startsAt: string; endsAt: string;
  format: 'online' | 'in-person'; location: string; actionUrl: string;
  status: 'draft' | 'published' | 'hidden';
}
export interface ManagedEvent extends EventForm { _id: string; image?: string }
export type ReviewVisibility = 'automatic' | 'featured' | 'hidden';
export interface ManagedFeedback {
  _id: string; rating: number; comment: string; createdAt: string;
  course: { _id: string; title: string };
  homeVisibility: ReviewVisibility;
}

@Injectable({ providedIn: 'root' })
export class CommunityService {
  private readonly http = inject(HttpClient);
  private readonly eventsUrl = apiBaseUrl + '/events/manage';
  private readonly feedbackUrl = apiBaseUrl + '/home-feedback/manage';
  events() { return this.http.get<ManagedEvent[]>(this.eventsUrl); }
  save(event: EventForm, id?: string) {
    return id ? this.http.put<ManagedEvent>(this.eventsUrl + '/' + id, event) : this.http.post<ManagedEvent>(this.eventsUrl, event);
  }
  feedback() { return this.http.get<ManagedFeedback[]>(this.feedbackUrl); }
  uploadImage(id: string, file: File) {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<{ image: string }>(this.eventsUrl + '/' + id + '/image', body);
  }
  setVisibility(id: string, homeVisibility: ReviewVisibility) {
    return this.http.patch<{ homeVisibility: ReviewVisibility }>(this.feedbackUrl + '/' + id, { homeVisibility });
  }
}
