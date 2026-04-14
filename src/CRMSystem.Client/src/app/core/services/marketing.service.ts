import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export enum CampaignType {
  Email = 'Email',
  SMS = 'SMS',
  SocialMedia = 'SocialMedia',
  Ads = 'Ads',
  Automation = 'Automation'
}

export enum CampaignStatus {
  Draft = 'Draft',
  Active = 'Active',
  Paused = 'Paused',
  Completed = 'Completed'
}

export interface Campaign {
  id: string;
  title: string;
  type: string | CampaignType;
  status: string | CampaignStatus;
  budget: number;
  spent: number;
  targetAudience: string;
  startDate?: string;
  endDate?: string;
  createdDate: string;
}

export interface CampaignStats {
  totalCampaigns: number;
  activeCampaigns: number;
  totalBudget: number;
  totalSpent: number;
}

@Injectable({
  providedIn: 'root'
})
export class MarketingService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:5200/api/marketing'; 

  getCampaigns(): Observable<Campaign[]> {
    return this.http.get<Campaign[]>(this.apiUrl);
  }

  getCampaignById(id: string): Observable<Campaign> {
    return this.http.get<Campaign>(`${this.apiUrl}/${id}`);
  }

  createCampaign(campaign: Partial<Campaign>): Observable<any> {
    return this.http.post(this.apiUrl, campaign);
  }

  updateCampaign(id: string, campaign: Campaign): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, campaign);
  }

  toggleStatus(id: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}/toggle`, {});
  }

  deleteCampaign(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  getStats(): Observable<CampaignStats> {
    return this.http.get<CampaignStats>(`${this.apiUrl}/stats`);
  }
}
