import { Component, Input, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { catchError, of, switchMap } from 'rxjs';
import { AdminService, Person, Role, Profile } from '../../services/admin.service';

@Component({ selector: 'app-student-profile', standalone: true, imports: [FormsModule, DatePipe, RouterLink],
  templateUrl: './student-profile.component.html', styleUrl: './student-profile.component.scss' })
export class StudentProfileComponent implements OnInit {
  @Input() role: Role = 'student';
  private api = inject(AdminService);
  private destroy = inject(DestroyRef);
  error = '';
  loading = true;
  private route = inject(ActivatedRoute);
  profile?: Profile;
  form?: Pick<Person, 'name' | 'email' | 'status'>;
  saved = false;
  saving = false;
  ngOnInit() {
    this.route.paramMap.pipe(switchMap(params => {
      this.profile = undefined;
      this.saved = false;
      this.error = '';
      this.loading = true;
      return this.api.profile(params.get('id') ?? '').pipe(catchError(err => {
        this.error = err.error?.message ?? 'Unable to load profile'; return of(null);
      }));
    }), takeUntilDestroyed(this.destroy)).subscribe(data => {
      this.loading = false;
      if (data && data.user.role !== this.role) { this.error = 'Account not found'; return; }
      if (data) { this.profile = data; this.form = { name: data.user.name, email: data.user.email, status: data.user.status }; }
    });
  }
  save() {
    if (!this.profile || !this.form || this.saving) return;
    const id = this.profile.user._id;
    this.saving = true;
    this.error = ''; this.saved = false;
    this.api.save(id, this.form).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: ({user}) => {
        this.saving = false;
        if (this.profile?.user._id === user._id) {
          this.profile.user = user; this.form = { name: user.name, email: user.email, status: user.status }; this.saved = true;
        }
      },
      error: err => { this.saving = false; this.error = err.error?.message ?? 'Unable to save account'; }
    });
  }
}
