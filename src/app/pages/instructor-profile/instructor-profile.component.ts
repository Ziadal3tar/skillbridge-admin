import { Component } from '@angular/core';
import { StudentProfileComponent } from '../student-profile/student-profile.component';
@Component({ selector: 'app-instructor-profile', standalone: true, imports: [StudentProfileComponent], templateUrl: './instructor-profile.component.html' })
export class InstructorProfileComponent {}
