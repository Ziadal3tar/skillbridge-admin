import { DatePipe } from '@angular/common';
import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { CommunityService, EventForm, ManagedEvent } from '../../services/community.service';
import { ContentFeedback } from '../../services/content.service';

function localInput(iso: string) {
  const date = new Date(iso);
  return new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

@Component({
  standalone: true,
  imports: [DatePipe, FormsModule],
  templateUrl: './events.component.html'
})
export class EventsComponent {
  private readonly api = inject(CommunityService);
  private readonly titleInput = viewChild<ElementRef<HTMLInputElement>>('eventTitle');
  readonly feedback = new ContentFeedback();
  rows: ManagedEvent[] = [];
  draft?: EventForm;
  editing?: ManagedEvent;

  ngOnInit() { this.load(); }
  load() { return this.feedback.run(async () => { this.rows = await firstValueFrom(this.api.events()); }); }

  open(event?: ManagedEvent) {
    this.editing = event;
    this.feedback.error = this.feedback.message = '';
    this.draft = event ? { ...event, startsAt: localInput(event.startsAt), endsAt: localInput(event.endsAt) } :
      { title: '', description: '', format: 'online', startsAt: '', endsAt: '', location: '', actionUrl: '', status: 'draft' };
    requestAnimationFrame(() => this.titleInput()?.nativeElement.focus());
  }

  save(form: EventForm) {
    return this.feedback.run(async () => {
      const startsAt = new Date(form.startsAt);
      const endsAt = new Date(form.endsAt);
      if (!Number.isFinite(+startsAt) || !Number.isFinite(+endsAt) || endsAt <= startsAt) {
        throw { error: { message: 'The end date and time must be after the start.' } };
      }
      const saved = await firstValueFrom(this.api.save({ ...form, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() }, this.editing?._id));
      this.rows = [saved, ...this.rows.filter(row => row._id !== saved._id)].sort((a, b) => b.startsAt.localeCompare(a.startsAt));
      this.draft = undefined;
    }, 'Event saved.');
  }

  uploadImage(event: ManagedEvent, input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    return this.feedback.run(async () => {
      event.image = (await firstValueFrom(this.api.uploadImage(event._id, file))).image;
      input.value = '';
    }, 'Event image saved.');
  }
}
