import { AuthService } from '../../services/auth.service';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, switchMap, catchError, map, of, startWith } from 'rxjs';
import { apiBaseUrl } from '../../../environments/environment';
import { AfterViewInit, Component, OnDestroy, inject } from '@angular/core';
import { AsyncPipe, DecimalPipe, NgFor, NgClass, NgIf } from '@angular/common';
import { AdminService, Report } from '../../services/admin.service';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import Chart from 'chart.js/auto';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [AsyncPipe, DecimalPipe, NgFor, NgClass, NgIf, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements AfterViewInit, OnDestroy {
  readonly demo = inject(AuthService).user()?.publicDemo;
  readonly topRated = inject(HttpClient).get<{ _id: string; title: string; averageRating: number; totalReviews: number }[]>(apiBaseUrl + '/admin/top-rated').pipe(
    map(courses => ({ courses, loading: false, error: false })),
    startWith({ courses: [], loading: true, error: false }),
    catchError(() => of({ courses: [], loading: false, error: true }))
  );

  readonly days = new BehaviorSubject('0');
  private readonly http = inject(HttpClient);
  readonly activity = this.days.pipe(switchMap(days => this.http.get<{
    activity:Record<string,number>; statuses:Record<string,number>
  }>(apiBaseUrl + '/admin/enrollment-activity', {params:{days}}).pipe(
    map(data => ({data,error:false})), startWith({data:null,error:false}),
    catchError(() => of({data:null,error:true}))
  )));
  report?: Report;
  error = '';
  private api = inject(AdminService);
  private destroy = inject(DestroyRef);
  readonly destinations: Record<string,string> = {courses:'/courses', students:'/students', quizzes:'/quizzes', attempts:'/results'};
  readonly progressLabels: Record<string,string> = {notStarted:'Not started', inProgress:'In progress', completed:'Completed'};
  statCards: { key: string; title: string; icon: string; value: number }[] = [];
  private lineChart?: Chart;
  private barChart?: Chart;
  private observer?: MutationObserver;

  ngAfterViewInit(): void {
    this.api.dashboard().pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: data => {
        this.report = data;
        this.statCards = [
          ['Courses','courses','bi-collection'], ['Students','students','bi-people'],
          ['Lessons','lessons','bi-play-btn'], ['Quizzes','quizzes','bi-question-circle'],
          ['Enrollments','enrollments','bi-journal'], ['Submitted attempts','attempts','bi-check2-square'],
          ['Completed lessons','completions','bi-check2-circle'], ['Unique quiz students','quizStudents','bi-person-check']
        ].map(([title,key,icon]) => ({ key, title, icon, value: data.totals[key] }));
        this.renderCharts();
      },
      error: () => this.error = 'Unable to load dashboard reports.'
    });

    // ✅ راقب تغيّر الكلاس (dark-mode) على <body> لتحديث الألوان فورًا
    this.observer = new MutationObserver(() => {
      this.updateChartsTheme();
    });

    this.observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.lineChart?.destroy();
    this.barChart?.destroy();
  }

  private renderCharts(): void {
    const theme = getComputedStyle(document.body);
    const gridColor = theme.getPropertyValue('--card-border').trim();
    const textColor = theme.getPropertyValue('--ui-muted').trim();

    const lineCanvas = document.getElementById(
      'studentsChart'
    ) as HTMLCanvasElement;
    const barCanvas = document.getElementById(
      'coursesBar'
    ) as HTMLCanvasElement;

    // ✅ Line Chart
    this.lineChart = new Chart(lineCanvas, {
      type: 'line',
      data: {
        labels: this.report!.weeks.map(row => row.label),
        datasets: [
          {
            data: this.report!.weeks.map(row => row.count),
            borderColor: theme.getPropertyValue('--ui-chart-line').trim(),
            backgroundColor: theme.getPropertyValue('--ui-chart-fill').trim(),
            fill: true,
            tension: 0.25,
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            grid: { color: gridColor },
            ticks: { color: textColor },
          },
          y: {
            grid: { color: gridColor },
            ticks: { color: textColor },
          },
        },
      },
    });

    // ✅ Bar Chart
    this.barChart = new Chart(barCanvas, {
      type: 'bar',
      data: {
        labels: this.report!.categories.map(row => row.label),
        datasets: [
          {
            data: this.report!.categories.map(row => row.count),
            backgroundColor: theme.getPropertyValue('--ui-chart-bar').trim(),
            borderRadius: 6,
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            grid: { color: gridColor },
            ticks: { color: textColor },
          },
          y: {
            grid: { color: gridColor },
            ticks: { color: textColor },
          },
        },
      },
    });
  }

  private updateChartsTheme(): void {
    const theme = getComputedStyle(document.body);
    const gridColor = theme.getPropertyValue('--card-border').trim();
    const textColor = theme.getPropertyValue('--ui-muted').trim();


    // ✅ تحديث ألوان الخطوط والنصوص في الرسوم عند تبديل الوضع
    [this.lineChart, this.barChart].forEach((chart:any) => {
      if (chart) {
        chart.options.scales!['x'].grid!.color = gridColor;
        chart.options.scales!['y'].grid!.color = gridColor;
        chart.options.scales!['x'].ticks!.color = textColor;
        chart.options.scales!['y'].ticks!.color = textColor;

        if (chart.config.type === 'bar') {
          chart.data.datasets[0].backgroundColor = theme.getPropertyValue('--ui-chart-bar').trim();
        } else {
          chart.data.datasets[0].borderColor = theme.getPropertyValue('--ui-chart-line').trim();
          chart.data.datasets[0].backgroundColor = theme.getPropertyValue('--ui-chart-fill').trim();
        }

        chart.update();
      }
    });
  }
}
