import { Component, OnInit, inject, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialModule } from '../../shared/material.module';
import { CustomerService, ActivityLog } from '../../core/services/customer.service';
import { MarketingService, Campaign } from '../../core/services/marketing.service';
import { Router } from '@angular/router';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MaterialModule],
  templateUrl: './dashboard.component.html',
  styles: [`
    /* 🌟 SIFIR SCROLL, TAM EKRAN TASARIM */
    .dashboard-wrapper { 
      padding: 16px 24px; 
      background-color: transparent; 
      height: calc(100vh - 64px); 
      overflow: hidden; 
      font-family: 'Inter', 'Roboto', sans-serif; 
      display: flex;
      flex-direction: column;
    }
    
    .dashboard-header { margin-bottom: 8px; flex-shrink: 0; }
    .page-title { font-size: 1.1rem; font-weight: 600; color: #1e293b; margin: 0; }
    
    /* 🌟 ÜST BİLGİ KARTLARI */
    .stats-row {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 12px;
      flex-shrink: 0; 
    }
    .mini-stat-card {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 20px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(0,0,0,0.04);
      min-height: 60px; 
    }
    .stat-total { background-color: #f0f9ff; border-left: 4px solid #3b82f6; }
    .stat-active { background-color: #f0fdf4; border-left: 4px solid #10b981; }
    .stat-passive { background-color: #fffbeb; border-left: 4px solid #f59e0b; }

    .stat-info { display: flex; flex-direction: column; gap: 2px; }
    .stat-title { font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; }
    .stat-value { font-size: 1.6rem; font-weight: 700; color: #1e293b; line-height: 1; margin: 0; }
    .stat-icon { font-size: 32px !important; width: 32px !important; height: 32px !important; opacity: 0.6; }
    .stat-total .stat-icon { color: #3b82f6; }
    .stat-active .stat-icon { color: #10b981; }
    .stat-passive .stat-icon { color: #f59e0b; }

    /* 🌟 ANA IZGARA */
    .widget-grid { 
      display: grid; 
      grid-template-columns: repeat(3, 1fr); 
      grid-template-rows: repeat(3, minmax(0, 1fr)); 
      gap: 12px; 
      flex: 1; 
      min-height: 0; 
    }
    
    .widget-card { 
      border-radius: 6px; 
      box-shadow: 0 1px 2px rgba(0,0,0,0.06) !important; 
      background: #ffffff; 
      border: 1px solid #e2e8f0; 
      display: flex; 
      flex-direction: column; 
      height: 100%; 
      overflow: hidden;
    }
    .widget-card.span-2 { grid-column: span 2; }
    ::ng-deep .widget-card .mat-mdc-card-header { padding: 10px 14px 0 14px; flex-shrink: 0; }
    ::ng-deep .widget-card .mat-mdc-card-title { font-size: 0.8rem; font-weight: 600; color: #334155; }
    .spacer { flex: 1 1 auto; }
    .subtitle { font-size: 0.65rem; color: #94a3b8; }

    /* 🌟 GRAFİK KUTULARI (Kesmeyi Önleyen Blok Yapı) */
    .chart-wrapper {
      flex: 1;
      position: relative;
      width: 100%;
      min-height: 0; 
      padding: 8px; /* Çok fazla boşluk verip grafiği ezmemesi için dengeli padding */
      display: block; /* Flexbox iptal edildi, canvas doğal yayılsın diye */
    }
    canvas { 
      display: block; 
      width: 100% !important; 
      height: 100% !important; 
    }
    
    /* Listeler */
    .simple-list { list-style: none; padding: 0 14px; margin: 0; flex: 1; overflow-y: auto;}
    .simple-list li { padding: 8px 0; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; font-size: 0.75rem; color: #475569; }
    .simple-list li:last-child { border-bottom: none; }
    .list-icon { font-size: 14px; height: 14px; width: 14px; color: #94a3b8; cursor: pointer; }
    .list-text { display: flex; flex-direction: column; }
    .list-text .title { font-weight: 500; color: #334155; }
    .list-text .desc { font-size: 0.65rem; color: #94a3b8; margin-top: 2px; }
    .status-badge { padding: 2px 6px; border-radius: 4px; font-size: 0.6rem; font-weight: 600; }
  `]
})
export class DashboardComponent implements OnInit, AfterViewInit {
  private customerService = inject(CustomerService);
  private marketingService = inject(MarketingService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef); 

  stats = { totalCustomers: 0, activeCustomers: 0, passiveCustomers: 0 };
  trends: any;
  recentActivities: ActivityLog[] = [];
  upcomingCampaigns: Campaign[] = [];

  ngOnInit(): void {
    this.loadStats();
    this.loadRecentActivities();
    this.loadUpcomingCampaigns();
  }

  ngAfterViewInit(): void {
    this.loadChartData();
  }

  loadStats() {
    this.customerService.getStats().subscribe({
      next: (data: any) => {
        this.stats = {
          totalCustomers: data.totalCustomers ?? data.TotalCustomers ?? 0,
          activeCustomers: data.activeCustomers ?? data.ActiveCustomers ?? 0,
          passiveCustomers: data.passiveCustomers ?? data.PassiveCustomers ?? 0
        };
        this.cdr.detectChanges(); 
      },
      error: (err) => console.error('İstatistik hatası:', err)
    });
  }

  loadRecentActivities() {
    this.customerService.getRecentActivities(5).subscribe({
      next: (data: ActivityLog[]) => {
        this.recentActivities = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Aktivite hatası:', err)
    });
  }

  loadUpcomingCampaigns() {
    this.marketingService.getCampaigns().subscribe({
      next: (data: Campaign[]) => {
        this.upcomingCampaigns = data.filter(c => c.status === 'Active' || c.status === 'Draft').slice(0, 3);
        this.cdr.detectChanges();
      },
      error: () => {}
    });
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }

  loadChartData() {
    this.customerService.getContactByLabelChartData().subscribe(data => {
      this.renderDonutChart(data.map((d: any) => d.label ?? d.Label), data.map((d: any) => d.value ?? d.Value));
    });

    this.customerService.getTrends().subscribe(data => {
      this.trends = {
        labels: data.labels ?? data.Labels,
        wonTrend: data.wonTrend ?? data.WonTrend,
        lostTrend: data.lostTrend ?? data.LostTrend,
        personTrend: data.personTrend ?? data.PersonTrend
      };
      this.renderTrendsChart();
      this.renderPersonTrendChart();
    });

    this.customerService.getDealsByPipelineChartData().subscribe(data => {
      this.renderBarChart(data.map((d: any) => d.label ?? d.Label), data.map((d: any) => d.value ?? d.Value));
    });

    this.customerService.getSegmentationChartData().subscribe(data => {
      this.renderSegmentationChart(data.map((d: any) => d.label ?? d.Label), data.map((d: any) => d.value ?? d.Value));
    });
  }

  // 🌟 GRAFİKLERDEKİ SİHİRLİ DOKUNUŞ: layout: { padding: { ... } } 
  // Bu kod sayesinde Chart.js içeriden boşluk bırakır ve noktaları/yazıları ASLA kesmez!

  renderDonutChart(labels: string[], data: number[]) {
    new Chart('donutChart', {
      type: 'doughnut',
      data: { labels: labels, datasets: [{ data: data, backgroundColor: ['#10b981', '#ef4444', '#f59e0b', '#3b82f6'], borderWidth: 0 }] },
      options: { 
        responsive: true, 
        maintainAspectRatio: false, 
        layout: { padding: 10 }, /* 🌟 İç boşluk */
        cutout: '70%', 
        plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { size: 10 } } } } 
      }
    });
  }

  renderTrendsChart() {
    new Chart('trendsChart', {
      type: 'line',
      data: {
        labels: this.trends.labels,
        datasets: [
          { label: 'Kazanılan', data: this.trends.wonTrend, borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)', fill: true, tension: 0.4 },
          { label: 'Kaybedilen', data: this.trends.lostTrend, borderColor: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)', fill: true, tension: 0.4 }
        ]
      },
      options: { 
        responsive: true, 
        maintainAspectRatio: false, 
        layout: { padding: { left: 10, right: 25, top: 10, bottom: 0 } }, /* 🌟 En sağdaki Mar yazısı ve nokta kesilmesin diye SAĞA 25px boşluk verdik! */
        plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { size: 10 } } } }, 
        scales: { x: { grid: { display: false } }, y: { display: false, grid: { display: false } } } 
      }
    });
  }

  renderPersonTrendChart() {
    new Chart('personTrendChart', {
      type: 'line',
      data: {
        labels: this.trends.labels,
        datasets: [{ label: 'Kişi Eğilimi', data: this.trends.personTrend, borderColor: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.1)', fill: true, tension: 0.4 }]
      },
      options: { 
        responsive: true, 
        maintainAspectRatio: false, 
        layout: { padding: { left: 10, right: 30, top: 10, bottom: 5 } }, /* 🌟 Sağdan taşmayı engeller */
        plugins: { legend: { display: false } }, 
        scales: { x: { grid: { display: false } }, y: { display: false, grid: { display: false }, suggestedMin: 0 } } 
      }
    });
  }

  renderBarChart(labels: string[], data: number[]) {
    new Chart('barChart', {
      type: 'bar',
      data: { labels: labels, datasets: [{ data: data, backgroundColor: ['#3b82f6', '#f59e0b', '#ef4444', '#10b981'], borderRadius: 4, barPercentage: 0.5 }] },
      options: { 
        responsive: true, 
        maintainAspectRatio: false, 
        indexAxis: 'y', 
        layout: { padding: { left: 0, right: 30, top: 0, bottom: 0 } }, /* 🌟 Çubuklar sağ kenara çarpıp kesilmesin diye sağa boşluk */
        plugins: { legend: { display: false } }, 
        scales: { 
          x: { display: false, grid: { display: false } }, 
          y: { border: { display: false }, grid: { display: false }, ticks: { font: { size: 10 }, autoSkip: false } } 
        } 
      }
    });
  }

  renderSegmentationChart(labels: string[], data: number[]) {
    new Chart('segmentationChart', {
      type: 'pie',
      data: { labels: labels, datasets: [{ data: data, backgroundColor: ['#1e293b', '#06b6d4'], borderWidth: 0 }] },
      options: { 
        responsive: true, 
        maintainAspectRatio: false, 
        layout: { padding: 10 }, /* 🌟 İç boşluk */
        plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { size: 10 } } } } 
      }
    });
  }

  // 🌟 Aktivite türüne göre ikon döndürür
  getActivityIcon(action: string): string {
    if (action.includes('Eklendi')) return 'person_add';
    if (action.includes('Güncellendi')) return 'edit';
    if (action.includes('Silindi')) return 'delete';
    if (action.includes('Başlatıldı')) return 'rocket_launch';
    return 'history';
  }

  // 🌟 Aktivite türüne göre badge renkleri döndürür
  getActivityBadge(action: string): { bg: string; color: string; label: string } {
    if (action.includes('Eklendi')) return { bg: '#dcfce7', color: '#16a34a', label: 'Eklendi' };
    if (action.includes('Güncellendi')) return { bg: '#dbeafe', color: '#2563eb', label: 'Güncellendi' };
    if (action.includes('Silindi')) return { bg: '#fee2e2', color: '#dc2626', label: 'Silindi' };
    if (action.includes('Başlatıldı')) return { bg: '#f3e8ff', color: '#7c3aed', label: 'Sistem' };
    return { bg: '#f1f5f9', color: '#64748b', label: 'Diğer' };
  }

  // 🌟 Tarihi okunabilir formata çevirir
  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dk önce`;
    if (diffHours < 24) return `${diffHours} saat önce`;
    if (diffDays < 7) return `${diffDays} gün önce`;
    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  }
}