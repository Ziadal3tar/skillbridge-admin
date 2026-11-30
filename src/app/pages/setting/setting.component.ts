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
