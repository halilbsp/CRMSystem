import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export enum TaskPriority {
  Low,
  Medium,
  High
}

export interface CrmTask {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  isCompleted: boolean;
  priority: TaskPriority;
  assignedTo?: string;
  relatedDealId?: string;
  relatedCustomerId?: string;
  createdDate: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  entityName: string;
  entityId: string;
  details: string;
  userId: string;
  createdDate: string;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private http = inject(HttpClient);
  
  private apiUrl = 'http://localhost:5200/api/tasks'; 
  private activitiesUrl = 'http://localhost:5200/api/activities';

  getTasks(): Observable<CrmTask[]> {
    return this.http.get<CrmTask[]>(this.apiUrl);
  }

  getTaskById(id: string): Observable<CrmTask> {
    return this.http.get<CrmTask>(`${this.apiUrl}/${id}`);
  }

  createTask(task: Partial<CrmTask>): Observable<any> {
    return this.http.post(this.apiUrl, task);
  }

  updateTask(id: string, task: CrmTask): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, task);
  }

  toggleComplete(id: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}/toggle`, {});
  }

  deleteTask(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  // Aktiviteler
  getAllActivities(): Observable<ActivityLog[]> {
    return this.http.get<ActivityLog[]>(this.activitiesUrl);
  }
}
