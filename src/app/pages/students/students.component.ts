import { Component, Input, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { Subject, catchError, of, switchMap } from 'rxjs';
import { AdminService, Person, Role } from '../../services/admin.service';

@Component({ selector: 'app-students', standalone: true, imports: [FormsModule, DatePipe, RouterLink],
  templateUrl: './students.component.html', styleUrl: './students.component.scss' })
export class StudentsComponent implements OnInit {
  @Input() role: Role = 'student';
  private api = inject(AdminService);
  private destroy = inject(DestroyRef);
  error = '';
  loading = true;
  search = '';
  status = '';
  page = 1;
  limit = 15;
  total = 0;
  rows: Person[] = [];
  private requests = new Subject<void>();
  ngOnInit() {
    this.requests.pipe(switchMap(() => this.api.list(this.role, this.search, this.status, this.page)
      .pipe(catchError(err => { this.error = err.error?.message ?? 'Unable to load accounts'; return of(null); }))),
      takeUntilDestroyed(this.destroy)).subscribe(data => {
        this.loading = false;
        this.rows = data?.items ?? []; this.total = data?.total ?? 0; this.limit = data?.limit ?? 15;
      });
    this.load(1);
  }
  load(page: number) {
    this.page = page; this.error = ''; this.loading = true; this.requests.next();
  }
}
