import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export enum CaseStatus {
  Open = 'Open',
  InProgress = 'InProgress',
  Resolved = 'Resolved',
  Closed = 'Closed'
}

export enum CasePriority {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
  Critical = 'Critical'
}

export interface SupportCase {
  id: string;
  title: string;
  description: string;
  customerName: string;
  assignedTo: string;
  status: string | CaseStatus;
  priority: string | CasePriority;
  createdDate: string;
  resolvedDate?: string;
}

export interface CaseStats {
  totalCases: number;
  openCases: number;
  inProgressCases: number;
  resolvedCases: number;
  highCritical: number;
}

@Injectable({
  providedIn: 'root'
})
export class CasesService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:5200/api/cases'; 

  getCases(): Observable<SupportCase[]> {
    return this.http.get<SupportCase[]>(this.apiUrl);
  }

  getCaseById(id: string): Observable<SupportCase> {
    return this.http.get<SupportCase>(`${this.apiUrl}/${id}`);
  }

  createCase(supportCase: Partial<SupportCase>): Observable<any> {
    return this.http.post(this.apiUrl, supportCase);
  }

  updateCase(id: string, supportCase: SupportCase): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, supportCase);
  }

  deleteCase(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  getStats(): Observable<CaseStats> {
    return this.http.get<CaseStats>(`${this.apiUrl}/stats`);
  }
}
