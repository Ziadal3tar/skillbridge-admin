import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AsyncPipe } from '@angular/common';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { apiBaseUrl } from '../../../environments/environment';

interface RecordsPage {
  items: { _id: string; name: string; detail: string; value: string | number }[];
  total: number; limit: number;
}
const names: Record<string,string> = {lessons:'Lessons', completions:'Completed lessons', quizStudents:'Unique quiz students',
  enrollments:'Enrollments', completed:'Completed', inProgress:'In progress', notStarted:'Not started'};

@Component({standalone:true,imports:[AsyncPipe,RouterLink],template: `
<a routerLink="/">← Dashboard</a>
@if(view | async; as state){
  <h1>{{state.title}}</h1>
  <p>{{state.period}}</p>
  @if(state.error){<p role="alert">Unable to load records.</p>}
  @else if(state.data; as data){
    <p>{{data.total}} records</p>
    <ul class="list-group">@for(row of data.items;track row._id){
      <li class="list-group-item"><strong>{{row.name}}</strong> · {{row.detail}} · {{labels[row.value] || row.value}}</li>
    } @empty {<li class="list-group-item">No matching records.</li>}</ul>
    <nav class="d-flex gap-3 my-3" aria-label="Report pages">
      @if(state.page > 1){<a routerLink="." queryParamsHandling="merge" [queryParams]="{page:state.page-1}">Previous page</a>}
      @if(state.page*data.limit < data.total){<a routerLink="." queryParamsHandling="merge" [queryParams]="{page:state.page+1}">Next page</a>}
    </nav>
  } @else {<p role="status">Loading records…</p>}
}`})
export class ReportRowsComponent {
  readonly labels = names;
  private http = inject(HttpClient);
  readonly view = inject(ActivatedRoute).queryParamMap.pipe(switchMap(params=>{
    const metric=params.get('metric') || 'enrollments', state=params.get('state') || '';
    const days=params.get('days') || '0', page=Number(params.get('page') || 1);
    const base={page,title:[names[metric],names[state]].filter(Boolean).join(' · '),period:days==='0'?'All time':'Enrolled in the last '+days+' days'};
    return this.http.get<RecordsPage>(apiBaseUrl+'/admin/report-rows',{params:{metric,state,days,page}}).pipe(
      map(data=>({...base,data,error:false})), startWith({...base,data:null,error:false}),
      catchError(()=>of({...base,data:null,error:true})));
  }));
}
