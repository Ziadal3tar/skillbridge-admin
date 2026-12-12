import { HttpClient } from '@angular/common/http';
import { apiBaseUrl } from '../../../environments/environment';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  readonly session = inject(AuthService);
  private readonly router = inject(Router);
  recovery = false;
  recoveryKey = '';
  recovering = false;
  requestEmailKey() {
    this.http.post<{message:string}>(apiBaseUrl + '/auth/request-recovery',{email:this.email}).subscribe({
      next: result => this.error = result.message, error: err => this.error = err.error?.message || 'Unable to deliver email.'
    });
  }
  private readonly http = inject(HttpClient);
  resetPassword() {
    if (this.recovering) return;
    this.recovering = true;
    this.http.post(apiBaseUrl + '/auth/recover', { email: this.email, password: this.password, recoveryKey: this.recoveryKey })
      .pipe(finalize(() => this.recovering = false)).subscribe({
        next: () => { this.recovery = false; this.recoveryKey = ''; this.password = ''; this.error = ''; this.session.notice.set('Password updated. Sign in again.'); },
        error: err => this.error = err.error?.message || 'Unable to reset password.'
      });
  }
  demo?: { email: string; password: string };
  demoMessage = '';
  readonly fields = ['email', 'password'] as const;

  ngOnInit() {
    this.http.get<{ email: string; password: string }>(apiBaseUrl + '/auth/demo/admin').subscribe({
      next: credentials => {
        this.demo = credentials;
        
      },
      error: () => this.demoMessage = 'Demo temporarily unavailable.'
    });
  }

  fillDemo() {
    if (!this.demo) return;
    this.needsCode = false; this.code = '';
    this.email = this.demo.email;
    this.password = this.demo.password;
    this.error = '';
    this.demoMessage = 'Both fields filled. Sign in to continue.';
  }

  async copyDemo(field: 'email' | 'password') {
    if (!this.demo) return;
    try {
      await navigator.clipboard.writeText(this.demo[field]);
      this.demoMessage = field === 'email' ? 'Email copied.' : 'Password copied.';
    } catch {
      this.demoMessage = 'Copy unavailable. Select either row to fill both fields.';
    }
  }

  email = '';
  password = '';
  code = '';
  needsCode = false;
  error = '';
  busy = false;

  submit() {
    if (this.busy) return;
    this.error = '';
    this.session.notice.set('');
    this.busy = true;
    this.session.login(this.email, this.password, this.code).pipe(finalize(() => this.busy = false)).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: err => {
        if (err.error?.requiresOtp) this.needsCode = true;
        this.error = err.status === 403 ? 'Administrator access is required for this dashboard.'
          : err.status === 0 ? 'Unable to reach SkillBridge. Try again shortly.'
          : err.error?.message || 'Unable to sign in. Please try again.';
      }
    });
  }
}
