import { Component, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CommunityService, ManagedFeedback, ReviewVisibility } from '../../services/community.service';
import { ContentFeedback } from '../../services/content.service';

@Component({
  standalone: true,
  templateUrl: './feedback.component.html'
})
export class FeedbackComponent {
  private readonly api = inject(CommunityService);
  readonly feedback = new ContentFeedback();
  rows: ManagedFeedback[] = [];

  ngOnInit() { this.load(); }
  load() { return this.feedback.run(async () => { this.rows = await firstValueFrom(this.api.feedback()); }); }
  set(row: ManagedFeedback, value: string, select: HTMLSelectElement) {
    select.value = row.homeVisibility;
    return this.feedback.run(async () => {
      const saved = await firstValueFrom(this.api.setVisibility(row._id, value as ReviewVisibility));
      row.homeVisibility = saved.homeVisibility;
      select.value = saved.homeVisibility;
    }, 'Homepage visibility saved.');
  }
}
