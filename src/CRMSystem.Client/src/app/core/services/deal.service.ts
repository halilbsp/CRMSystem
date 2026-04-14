import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Deal {
  id: string;
  title: string;
  customerId: string;
  value: number;
  expectedCloseDate: string;
  stage: string;
  createdDate: string;
}

export interface DealColumn {
  stage: string;
  displayName: string;
  icon: string;
  color: string;
  deals: Deal[];
}

@Injectable({
  providedIn: 'root'
})
export class DealService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:5200/api/deals';

  getAll(): Observable<Deal[]> {
    return this.http.get<Deal[]>(this.apiUrl);
  }

  create(deal: Partial<Deal>): Observable<any> {
    return this.http.post(this.apiUrl, deal);
  }

  updateStage(id: string, stage: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}/stage`, { stage });
  }

  update(id: string, deal: Partial<Deal>): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, deal);
  }

  delete(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  getStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/stats`);
  }
}
