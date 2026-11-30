import { HttpClient } from '@angular/common/http';
import { apiBaseUrl } from '../../../environments/environment';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ContentFeedback } from '../../services/content.service';

@Component({
  selector: 'app-setting',
  standalone: true,
  imports: [FormsModule,CommonModule],
  templateUrl: './setting.component.html',
  styleUrls: ['./setting.component.scss']
})
export class SettingComponent {
  readonly auth = inject(AuthService);
  user = { name: this.auth.user()?.name ?? '', email: this.auth.user()?.email ?? '' };
  verifyMailbox(password: string, code: string) {
    this.http.post<{message:string}>(apiBaseUrl + '/auth/verify-mailbox',{password,code}).subscribe({
      next: result => this.keyMessage = result.message, error: err => this.keyMessage = err.error?.message || 'Unable to verify mailbox.'
    });
  }
  private readonly http = inject(HttpClient);
  keyMessage = '';
  keyBusy = false;
  createKey(input: HTMLInputElement) {
    if (!input.value || this.keyBusy) return;
    this.keyBusy = true;
    this.http.post<{key:string}>(apiBaseUrl + '/auth/recovery-key', {password:input.value}).subscribe({
      next: result => { this.keyMessage = result.key; this.keyBusy = false; input.value = ''; },
      error: err => { this.keyMessage = err.error?.message || 'Unable to create key'; this.keyBusy = false; }
    });
  }
  busy = false;
  message = '';
  readonly media = new ContentFeedback();

  preview = '';
  selected?: File;
  choose(input:HTMLInputElement) {
    this.clearPreview();
    this.media.error = this.media.message = '';
    const file = input.files?.[0];
    if (!file) return;
    if (!['image/jpeg','image/png'].includes(file.type) || file.size > 5*1024*1024) {
      input.value = '';
      this.media.error = 'Choose a JPEG or PNG up to 5 MB.';
      return;
    }
    this.selected = file;
    this.preview = URL.createObjectURL(file);
  }
  private clearPreview() {
    if (this.preview) URL.revokeObjectURL(this.preview);
    this.preview = '';
    this.selected = undefined;
  }
  ngOnDestroy() { this.clearPreview(); }
  upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    return this.media.run(async () => {
      await firstValueFrom(this.auth.uploadProfileImage(file));
      input.value = '';
      this.clearPreview();
    }, 'Profile image updated.');
  }

  get theme() { return document.body.classList.contains('dark-mode') ? 'dark' : 'light'; }
  readonly accentColors = [
    { label: 'Terracotta', value: 'var(--ui-accent)' },
    { label: 'Sand', value: 'var(--ui-gold)' },
    { label: 'Forest', value: 'var(--sidebar)' }
  ];
  accentColor = this.accentColors.find(color => color.value === localStorage.getItem('accent'))?.value ?? this.accentColors[0].value;

  toggleTheme() {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('theme', this.theme);
  }

  changeAccentColor(color: string) {
    this.accentColor = color;
    document.documentElement.style.setProperty('--icon-bg', color);
    localStorage.setItem('accent', color);
  }

  saveSettings() {
    if (this.busy) return;
    this.busy = true; this.message = '';
    this.auth.saveProfile(this.user.name, this.user.email).subscribe({
      next: ({user}) => { this.user = { name: user.name, email: user.email }; this.message = 'Profile saved.'; this.busy = false; },
      error: err => { this.message = err.error?.message ?? 'Unable to save profile'; this.busy = false; }
    });
  }
}
