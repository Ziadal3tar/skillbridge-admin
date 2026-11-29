import { Component } from '@angular/core';
import { StudentsComponent } from '../students/students.component';
@Component({ selector: 'app-instructors', standalone: true, imports: [StudentsComponent], templateUrl: './instructors.component.html' })
export class InstructorsComponent {}
