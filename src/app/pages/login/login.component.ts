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
  email = '';
  password = '';
  error = '';
  busy = false;

  submit() {
    if (this.busy) return;
    this.error = '';
    this.session.notice.set('');
    this.busy = true;
    this.session.login(this.email, this.password).pipe(finalize(() => this.busy = false)).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: err => {
        this.error = err.status === 403 ? 'Administrator access is required for this dashboard.'
          : err.status === 0 ? 'Unable to reach SkillBridge. Try again shortly.'
          : err.error?.message || 'Unable to sign in. Please try again.';
      }
    });
  }
}
