import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaterialModule } from '../../shared/material.module';
import { CasesService, SupportCase, CaseStats, CaseStatus, CasePriority } from '../../core/services/cases.service';
import { SignalRService } from '../../core/services/signalr.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-case-edit-dialog',
  standalone: true,
  imports: [CommonModule, MaterialModule, FormsModule],
  template: `
    <h2 mat-dialog-title style="margin-bottom: 0;">Destek Talebini Düzenle</h2>
    <mat-dialog-content>
      <div class="edit-form" style="display: flex; flex-direction: column; gap: 12px; min-width: 400px; padding-top: 10px;">
        <mat-form-field appearance="outline" style="width: 100%;">
          <mat-label>Talep Başlığı</mat-label>
          <input matInput [(ngModel)]="data.title" required>
        </mat-form-field>

        <mat-form-field appearance="outline" style="width: 100%;">
          <mat-label>Açıklama</mat-label>
          <textarea matInput [(ngModel)]="data.description" rows="3"></textarea>
        </mat-form-field>
        
        <div class="row" style="display: flex; gap: 16px;">
          <mat-form-field appearance="outline" style="flex: 1;">
            <mat-label>Müşteri / Kurum</mat-label>
            <input matInput [(ngModel)]="data.customerName" required>
          </mat-form-field>
          <mat-form-field appearance="outline" style="flex: 1;">
            <mat-label>Atanan Kişi (Teknisyen)</mat-label>
            <input matInput [(ngModel)]="data.assignedTo">
          </mat-form-field>
        </div>

        <div class="row" style="display: flex; gap: 16px;">
          <mat-form-field appearance="outline" style="flex: 1;">
            <mat-label>Durum</mat-label>
            <mat-select [(ngModel)]="data.status">
              <mat-option value="Open">Açık</mat-option>
              <mat-option value="InProgress">İşlemde</mat-option>
              <mat-option value="Resolved">Çözüldü</mat-option>
              <mat-option value="Closed">Kapatıldı</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" style="flex: 1;">
            <mat-label>Öncelik</mat-label>
            <mat-select [(ngModel)]="data.priority">
              <mat-option value="Low">Düşük</mat-option>
              <mat-option value="Medium">Orta</mat-option>
              <mat-option value="High">Yüksek</mat-option>
              <mat-option value="Critical">Kritik</mat-option>
            </mat-select>
          </mat-form-field>
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="cancel()">İptal</button>
      <button mat-raised-button color="primary" (click)="save()">Kaydet</button>
    </mat-dialog-actions>
  `
})
export class CaseEditDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<CaseEditDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: SupportCase
  ) {}
  cancel(): void { this.dialogRef.close(); }
  save(): void { this.dialogRef.close(this.data); }
}

@Component({
  selector: 'app-cases-board',
  standalone: true,
  imports: [CommonModule, MaterialModule, FormsModule],
  template: `
    <div class="cases-wrapper">
      <div class="header-section">
        <h2 class="page-title">Destek Talepleri (Helpdesk)</h2>
        <p class="page-subtitle">Müşteri taleplerini, teknik destek bildirimlerini ve geri bildirimleri yönetin.</p>
      </div>

      <div class="stats-row">
        <div class="mini-stat-card stat-total">
          <div class="stat-info">
            <span class="stat-title">TOPLAM TALEP</span>
            <span class="stat-value">{{ stats.totalCases }}</span>
          </div>
          <mat-icon class="stat-icon">support_agent</mat-icon>
        </div>
        
        <div class="mini-stat-card stat-open">
          <div class="stat-info">
            <span class="stat-title">AÇIK TALEPLER</span>
            <span class="stat-value">{{ stats.openCases }}</span>
          </div>
          <mat-icon class="stat-icon">mark_email_unread</mat-icon>
        </div>

        <div class="mini-stat-card stat-resolved">
          <div class="stat-info">
            <span class="stat-title">ÇÖZÜMLENEN (TOPLAM)</span>
            <span class="stat-value">{{ stats.resolvedCases }}</span>
          </div>
          <mat-icon class="stat-icon">check_circle</mat-icon>
        </div>

        <div class="mini-stat-card stat-critical">
          <div class="stat-info">
            <span class="stat-title">YÜKSEK / KRİTİK</span>
            <span class="stat-value">{{ stats.highCritical }}</span>
          </div>
          <mat-icon class="stat-icon">warning_amber</mat-icon>
        </div>
      </div>

      <div class="split-board">
        
        <div class="board-column cases-panel">
          <div class="panel-header">
            <div class="title-with-icon">
              <mat-icon class="text-blue-500">list_alt</mat-icon>
              <h3>Tüm Destek Talepleri</h3>
            </div>
            <button mat-icon-button (click)="loadCases()" matTooltip="Yenile"><mat-icon>refresh</mat-icon></button>
          </div>

          <div class="cases-list">
            <div *ngIf="cases.length === 0" class="empty-state">
              <mat-icon>help_outline</mat-icon>
              <p>Aktif bir destek talebi bulunmuyor.</p>
            </div>
            
            <div class="case-card" *ngFor="let c of cases" [class.resolved]="c.status === 'Resolved' || c.status === 'Closed'">
              
              <div class="priority-indicator" [ngClass]="getPriorityClass(c.priority)"></div>
              
              <div class="case-icon-box" [ngClass]="getStatusIconClass(c.status)">
                <mat-icon>{{ getStatusIcon(c.status) }}</mat-icon>
              </div>

              <div class="case-content">
                <div class="case-header">
                  <span class="case-title">{{ c.title }}</span>
                  <div class="badge-group">
                    <span class="status-badge" [ngClass]="getStatusClass(c.status)">{{ getStatusLabel(c.status) }}</span>
                    <span class="priority-badge" [ngClass]="getPriorityBadgeClass(c.priority)">{{ getPriorityLabel(c.priority) }}</span>
                  </div>
                </div>
                
                <span class="case-desc">{{ c.description }}</span>
                
                <div class="case-meta">
                  <span class="customer-info"><mat-icon class="tiny-icon">person</mat-icon> {{ c.customerName }}</span>
                  <span class="assignee-info"><mat-icon class="tiny-icon">assignment_ind</mat-icon> {{ c.assignedTo || 'Atanmadı' }}</span>
                  <span class="date-info"><mat-icon class="tiny-icon">event</mat-icon> {{ formatDate(c.createdDate) }}</span>
                </div>
              </div>

              <div class="case-actions">
                <button mat-icon-button color="primary" (click)="openEditModal(c)" matTooltip="Görüntüle / Düzenle">
                  <mat-icon>edit</mat-icon>
                </button>
                <button mat-icon-button color="warn" (click)="deleteCase(c.id)" matTooltip="Talebi Sil">
                  <mat-icon>delete_outline</mat-icon>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="board-column add-panel">
          <div class="panel-header">
            <div class="title-with-icon">
              <mat-icon class="text-emerald-500">add_task</mat-icon>
              <h3>Yeni Talep Oluştur</h3>
            </div>
          </div>
          
          <div class="form-container">
            <div class="form-group">
              <label>Talep / Sorun Başlığı</label>
              <input type="text" [(ngModel)]="newCase.title" placeholder="Örn: Sistem bağlantı hatası">
            </div>

            <div class="form-group">
              <label>Açıklama / Detay</label>
              <textarea [(ngModel)]="newCase.description" rows="3" placeholder="Sorunun detaylarını buraya girin..."></textarea>
            </div>

            <div class="form-group">
              <label>Müşteri / Kurum</label>
              <input type="text" [(ngModel)]="newCase.customerName" placeholder="Müşteri adı">
            </div>

            <div class="form-group">
              <label>Öncelik Derecesi</label>
              <select [(ngModel)]="newCase.priority">
                <option value="Low">Düşük</option>
                <option value="Medium">Orta</option>
                <option value="High">Yüksek</option>
                <option value="Critical">Kritik (Acil)</option>
              </select>
            </div>

            <button mat-flat-button color="primary" class="submit-btn" (click)="createCase()" [disabled]="!newCase.title.trim() || !newCase.customerName.trim()">
              <mat-icon>send</mat-icon>
              Talebi Kaydet
            </button>
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .cases-wrapper { padding: 16px 24px; height: calc(100vh - 64px); display: flex; flex-direction: column; overflow: hidden; background: #f8fafc; font-family: 'Inter', sans-serif;}
    .header-section { margin-bottom: 20px; flex-shrink: 0; }
    .page-title { font-size: 1.4rem; font-weight: 700; color: #1e293b; margin: 0; }
    .page-subtitle { font-size: 0.85rem; color: #64748b; margin-top: 4px; }
    
    .stats-row { display: flex; gap: 16px; margin-bottom: 20px; flex-shrink: 0; }
    .mini-stat-card { flex: 1; display: flex; align-items: center; justify-content: space-between; padding: 12px 20px; border-radius: 12px; border: 1px solid #e2e8f0; background: #ffffff; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
    .stat-total { border-left: 4px solid #3b82f6; }
    .stat-open { border-left: 4px solid #f59e0b; }
    .stat-resolved { border-left: 4px solid #10b981; }
    .stat-critical { border-left: 4px solid #ef4444; }
    .stat-info { display: flex; flex-direction: column; gap: 4px; }
    .stat-title { font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; }
    .stat-value { font-size: 1.5rem; font-weight: 700; color: #1e293b; line-height: 1; }
    .stat-icon { font-size: 36px !important; width: 36px !important; height: 36px !important; opacity: 0.2; }
    .stat-total .stat-icon { color: #3b82f6; }
    .stat-open .stat-icon { color: #f59e0b; }
    .stat-resolved .stat-icon { color: #10b981; }
    .stat-critical .stat-icon { color: #ef4444; }

    .split-board { display: grid; grid-template-columns: 2fr 1fr; gap: 24px; flex: 1; min-height: 0; }
    .board-column { background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); display: flex; flex-direction: column; overflow: hidden; }
    .panel-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid #f1f5f9; background: #fdfdfd; }
    .title-with-icon { display: flex; align-items: center; gap: 10px; }
    .title-with-icon h3 { font-size: 1rem; font-weight: 600; color: #334155; margin: 0; }
    .text-blue-500 { color: #3b82f6; }
    .text-emerald-500 { color: #10b981; }

    .cases-list { padding: 16px; display: flex; flex-direction: column; gap: 12px; overflow-y: auto; flex: 1; }
    .empty-state { padding: 40px 20px; text-align: center; color: #94a3b8; display: flex; flex-direction: column; align-items: center; gap: 12px; }
    .empty-state mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.5; }
    
    .case-card { display: flex; align-items: center; padding: 16px; border: 1px solid #e2e8f0; border-radius: 12px; background: #fdfdfd; transition: all 0.2s; gap: 16px; position: relative; overflow: hidden;}
    .case-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); border-color: #cbd5e1; }
    .case-card.resolved { opacity: 0.70; background: #f8fafc; }
    
    .priority-indicator { position: absolute; left: 0; top: 0; bottom: 0; width: 4px; }
    .priority-low { background: #64748b; }
    .priority-medium { background: #3b82f6; }
    .priority-high { background: #f59e0b; }
    .priority-critical { background: #ef4444; }

    .case-icon-box { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-left: 4px; }
    .case-icon-box mat-icon { font-size: 24px; width: 24px; height: 24px; }
    
    .status-icon-open { background: #fffbeb; color: #f59e0b; }
    .status-icon-inprogress { background: #eff6ff; color: #3b82f6; }
    .status-icon-resolved { background: #ecfdf5; color: #10b981; }
    .status-icon-closed { background: #f1f5f9; color: #64748b; }

    .case-content { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .case-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
    .case-title { font-size: 1rem; font-weight: 600; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    
    .badge-group { display: flex; gap: 8px; }
    .status-badge { font-size: 0.65rem; padding: 3px 8px; border-radius: 12px; font-weight: 700; text-transform: uppercase; }
    .status-open { background: #fef3c7; color: #d97706; border: 1px solid #fde68a; }
    .status-inprogress { background: #dbeafe; color: #2563eb; border: 1px solid #bfdbfe; }
    .status-resolved { background: #dcfce7; color: #16a34a; border: 1px solid #bbf7d0; }
    .status-closed { background: #e2e8f0; color: #475569; border: 1px solid #cbd5e1; }

    .priority-badge { font-size: 0.65rem; padding: 3px 8px; border-radius: 12px; font-weight: 700; background: #ffffff; }
    .p-badge-low { color: #64748b; border: 1px solid #cbd5e1; }
    .p-badge-medium { color: #3b82f6; border: 1px solid #93c5fd; }
    .p-badge-high { color: #d97706; border: 1px solid #fcd34d; background: #fffbeb; }
    .p-badge-critical { color: #ef4444; border: 1px solid #fca5a5; background: #fef2f2; }

    .case-desc { font-size: 0.8rem; color: #475569; margin-bottom: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; max-width: 90%; }
    
    .case-meta { display: flex; gap: 16px; font-size: 0.75rem; color: #64748b; font-weight: 500; }
    .tiny-icon { font-size: 14px; width: 14px; height: 14px; vertical-align: text-bottom; margin-right: 2px; opacity: 0.7; }
    .case-actions { display: flex; gap: 4px; }

    .form-container { padding: 24px; display: flex; flex-direction: column; gap: 16px; overflow-y: auto;}
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group label { font-size: 0.8rem; font-weight: 600; color: #475569; }
    .form-group input, .form-group select, .form-group textarea { padding: 12px 16px; border: 1px solid #cbd5e1; border-radius: 8px; outline: none; font-size: 0.95rem; font-family: 'Inter', sans-serif; transition: border-color 0.2s; background: #fdfdfd; }
    .form-group textarea { resize: vertical; min-height: 80px; }
    .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: #10b981; box-shadow: 0 0 0 3px rgba(16,185,129,0.1); background: #ffffff; }
    .submit-btn { padding: 26px !important; font-size: 1rem !important; border-radius: 12px !important; margin-top: 10px; background-color: #10b981 }

    .cases-list::-webkit-scrollbar, .form-container::-webkit-scrollbar { width: 6px; }
    .cases-list::-webkit-scrollbar-track, .form-container::-webkit-scrollbar-track { background: transparent; }
    .cases-list::-webkit-scrollbar-thumb, .form-container::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
  `]
})
export class CasesBoardComponent implements OnInit, OnDestroy {
  casesService = inject(CasesService);
  signalRService = inject(SignalRService);
  snackBar = inject(MatSnackBar);
  cdr = inject(ChangeDetectorRef);
  dialog = inject(MatDialog);

  cases: SupportCase[] = [];
  stats: CaseStats = { totalCases: 0, openCases: 0, inProgressCases: 0, resolvedCases: 0, highCritical: 0 };
  
  newCase = {
    title: '',
    description: '',
    customerName: '',
    priority: 'Medium'
  };

  private sub!: Subscription;

  ngOnInit() {
    this.loadCases();
    this.loadStats();

    if (this.signalRService.notification$) {
      this.sub = this.signalRService.notification$.subscribe(() => {
        this.loadCases();
        this.loadStats();
      });
    }
  }

  ngOnDestroy() {
    if (this.sub) this.sub.unsubscribe();
  }

  loadCases() {
    this.casesService.getCases().subscribe({
      next: (res) => { this.cases = res; this.cdr.detectChanges(); },
      error: () => this.snackBar.open('Talepler yüklenirken hata oluştu!', 'Kapat', {duration: 3000})
    });
  }

  loadStats() {
    this.casesService.getStats().subscribe({
      next: (res) => { this.stats = res; this.cdr.detectChanges(); }
    });
  }

  createCase() {
    if (!this.newCase.title.trim() || !this.newCase.customerName.trim()) return;
    
    const caseData = {
      title: this.newCase.title,
      description: this.newCase.description,
      customerName: this.newCase.customerName,
      priority: this.newCase.priority,
      status: 'Open'
    };

    this.casesService.createCase(caseData).subscribe({
      next: () => {
        this.newCase = { title: '', description: '', customerName: '', priority: 'Medium' };
        this.snackBar.open('Destek talebi oluşturuldu!', 'Kapat', {duration: 2500});
        this.loadCases();
        this.loadStats();
      },
      error: () => this.snackBar.open('Hata oluştu!', 'Kapat', {duration: 3000})
    });
  }

  openEditModal(supportCase: SupportCase) {
    const dialogRef = this.dialog.open(CaseEditDialogComponent, {
      data: { ...supportCase },
      width: '550px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.casesService.updateCase(result.id, result).subscribe({
          next: () => {
            this.snackBar.open('Talep güncellendi!', 'Kapat', {duration: 2000});
            this.loadCases();
            this.loadStats();
          },
          error: () => this.snackBar.open('Güncelleme başarısız!', 'Kapat', {duration: 3000})
        });
      }
    });
  }

  deleteCase(id: string) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Talebi Sil',
        message: 'Kalıcı olarak silmek istediğinize emin misiniz?',
        confirmTitle: 'Sil',
        cancelTitle: 'Vazgeç'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if(result) {
        this.casesService.deleteCase(id).subscribe({
          next: () => {
            this.snackBar.open('Talep silindi.', 'Kapat', {duration: 2000});
            this.loadCases();
            this.loadStats();
          }
        });
      }
    });
  }

  // --- UI Helpers --- //

  getStatusIcon(status: string): string {
    if (status === 'Open') return 'mark_email_unread';
    if (status === 'InProgress') return 'engineering';
    if (status === 'Resolved') return 'check_circle';
    if (status === 'Closed') return 'archive';
    return 'help';
  }

  getStatusIconClass(status: string): string {
    if (status === 'Open') return 'status-icon-open';
    if (status === 'InProgress') return 'status-icon-inprogress';
    if (status === 'Resolved') return 'status-icon-resolved';
    if (status === 'Closed') return 'status-icon-closed';
    return 'status-icon-open';
  }

  getStatusLabel(status: string): string {
    if (status === 'Open') return 'Açık';
    if (status === 'InProgress') return 'İşlemde';
    if (status === 'Resolved') return 'Çözüldü';
    if (status === 'Closed') return 'Kapatıldı';
    return status;
  }

  getStatusClass(status: string): string {
    if (status === 'Open') return 'status-open';
    if (status === 'InProgress') return 'status-inprogress';
    if (status === 'Resolved') return 'status-resolved';
    if (status === 'Closed') return 'status-closed';
    return 'status-open';
  }

  getPriorityLabel(priority: string): string {
    if (priority === 'Low') return 'Düşük';
    if (priority === 'Medium') return 'Orta';
    if (priority === 'High') return 'Yüksek';
    if (priority === 'Critical') return 'Kritik';
    return priority;
  }

  getPriorityBadgeClass(priority: string): string {
    if (priority === 'Low') return 'p-badge-low';
    if (priority === 'Medium') return 'p-badge-medium';
    if (priority === 'High') return 'p-badge-high';
    if (priority === 'Critical') return 'p-badge-critical';
    return 'p-badge-medium';
  }

  getPriorityClass(priority: string): string {
    if (priority === 'Low') return 'priority-low';
    if (priority === 'Medium') return 'priority-medium';
    if (priority === 'High') return 'priority-high';
    if (priority === 'Critical') return 'priority-critical';
    return 'priority-medium';
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
}
