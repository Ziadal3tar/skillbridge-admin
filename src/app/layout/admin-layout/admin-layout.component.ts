import { AuthService } from '../../services/auth.service';
import { Component } from '@angular/core';
import { Router, NavigationEnd, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgClass],
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.scss']
})
export class AdminLayoutComponent {
  pageTitle = 'Dashboard';
  get isDarkMode() { return document.body.classList.contains('dark-mode'); }

  get links() {
    return this.session.user()?.publicDemo
      ? this.allLinks.filter(link => ['/', '/courses', '/quizzes', '/results'].includes(link.path))
      : this.allLinks;
  }
  readonly allLinks = [
    { path: '/', label: 'Dashboard', icon: 'bi-speedometer2' },
    { path: '/courses', label: 'Courses', icon: 'bi-journal-text' },
    { path: '/lessons', label: 'Lessons', icon: 'bi-play-btn' },
    { path: '/quizzes', label: 'Quizzes', icon: 'bi-question-circle' },
    { path: '/students', label: 'Students', icon: 'bi-people' },
    { path: '/instructors', label: 'Instructors', icon: 'bi-person-badge' },
    { path: '/results', label: 'Results', icon: 'bi-bar-chart-line' },
    { path: '/events', label: 'Events', icon: 'bi-calendar-event' },
    { path: '/feedback', label: 'Student feedback', icon: 'bi-chat-square-quote' },
    { path: '/settings', label: 'Settings', icon: 'bi-gear' }
  ];
  constructor(router: Router, readonly session: AuthService) {
    router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd), takeUntilDestroyed()).subscribe(event => {
      const section = '/' + event.urlAfterRedirects.split(/[/?#]/)[1];
      this.pageTitle = this.links.find(link => link.path === section)?.label ?? 'Dashboard';
    });
  }

  ngOnInit() {
    document.body.classList.toggle('dark-mode', localStorage.getItem('theme') === 'dark');
  }

  toggleTheme() {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('theme', this.isDarkMode ? 'dark' : 'light');
  }
}
