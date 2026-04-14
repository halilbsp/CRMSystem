import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaterialModule } from '../../shared/material.module';
import { MarketingService, Campaign, CampaignStats, CampaignType } from '../../core/services/marketing.service';
import { SignalRService } from '../../core/services/signalr.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-campaign-edit-dialog',
  standalone: true,
  imports: [CommonModule, MaterialModule, FormsModule],
  template: `
    <h2 mat-dialog-title style="margin-bottom: 0;">Kampanyayı Düzenle</h2>
    <mat-dialog-content>
      <div class="edit-form" style="display: flex; flex-direction: column; gap: 12px; min-width: 400px; padding-top: 10px;">
        <mat-form-field appearance="outline" style="width: 100%;">
          <mat-label>Kampanya Başlığı</mat-label>
          <input matInput [(ngModel)]="data.title" required>
        </mat-form-field>
        <mat-form-field appearance="outline" style="width: 100%;">
          <mat-label>Hedef Kitle</mat-label>
          <input matInput [(ngModel)]="data.targetAudience" required>
        </mat-form-field>
        <div class="row" style="display: flex; gap: 16px;">
          <mat-form-field appearance="outline" style="flex: 1;">
            <mat-label>Bütçe (₺)</mat-label>
            <input matInput type="number" [(ngModel)]="data.budget" required>
          </mat-form-field>
          <mat-form-field appearance="outline" style="flex: 1;">
            <mat-label>Harcanan (₺)</mat-label>
            <input matInput type="number" [(ngModel)]="data.spent">
          </mat-form-field>
        </div>
        <div class="row" style="display: flex; gap: 16px;">
          <mat-form-field appearance="outline" style="flex: 1;">
            <mat-label>Tür</mat-label>
            <mat-select [(ngModel)]="data.type">
              <mat-option value="Email">E-posta (Newsletter)</mat-option>
              <mat-option value="SMS">SMS / MMS</mat-option>
              <mat-option value="Ads">Google/Meta Reklamı</mat-option>
              <mat-option value="SocialMedia">Sosyal Medya</mat-option>
              <mat-option value="Automation">Otomasyon Senaryosu</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" style="flex: 1;">
            <mat-label>Durum</mat-label>
            <mat-select [(ngModel)]="data.status">
              <mat-option value="Active">Yayında</mat-option>
              <mat-option value="Paused">Durduruldu</mat-option>
              <mat-option value="Draft">Taslak</mat-option>
              <mat-option value="Completed">Tamamlandı</mat-option>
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
export class CampaignEditDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<CampaignEditDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: Campaign
  ) {}
  cancel(): void { this.dialogRef.close(); }
  save(): void { this.dialogRef.close(this.data); }
}

@Component({
  selector: 'app-marketing-board',
  standalone: true,
  imports: [CommonModule, MaterialModule, FormsModule],
  template: `
    <div class="marketing-wrapper">
      <div class="header-section">
        <h2 class="page-title">Kampanya ve Otomasyon</h2>
        <p class="page-subtitle">Marka iletişimleri, reklamlar ve pazarlama otomasyonları merkezi.</p>
      </div>

      <!-- METRİK KARTLARI (Tıpkı Dashboard gibi) -->
      <div class="stats-row">
        <div class="mini-stat-card stat-total">
          <div class="stat-info">
            <span class="stat-title">TOPLAM KAMPANYA</span>
            <span class="stat-value">{{ stats.totalCampaigns }}</span>
          </div>
          <mat-icon class="stat-icon">campaign</mat-icon>
        </div>
        
        <div class="mini-stat-card stat-active">
          <div class="stat-info">
            <span class="stat-title">AKTİF (YAYINDA)</span>
            <span class="stat-value">{{ stats.activeCampaigns }}</span>
          </div>
          <mat-icon class="stat-icon">rocket_launch</mat-icon>
        </div>

        <div class="mini-stat-card stat-budget">
          <div class="stat-info">
            <span class="stat-title">TOPLAM BÜTÇE</span>
            <span class="stat-value">{{ stats.totalBudget | currency:'TRY':'symbol':'1.0-0':'tr-TR' }}</span>
          </div>
          <mat-icon class="stat-icon">account_balance_wallet</mat-icon>
        </div>

        <div class="mini-stat-card stat-spent">
          <div class="stat-info">
            <span class="stat-title">HARCANAN</span>
            <span class="stat-value">{{ stats.totalSpent | currency:'TRY':'symbol':'1.0-0':'tr-TR' }}</span>
          </div>
          <mat-icon class="stat-icon">payments</mat-icon>
        </div>
      </div>

      <!-- KAMPANYA LİSTESİ VE EKLEME PANELİ -->
      <div class="split-board">
        
        <!-- SOL PANEL: KAMPANYA LİSTESİ -->
        <div class="board-column campaigns-panel">
          <div class="panel-header">
            <div class="title-with-icon">
              <mat-icon class="text-blue-500">list_alt</mat-icon>
              <h3>Tüm Kampanyalar</h3>
            </div>
            <button mat-icon-button (click)="loadCampaigns()" matTooltip="Yenile"><mat-icon>refresh</mat-icon></button>
          </div>

          <div class="campaign-list">
            <div *ngIf="campaigns.length === 0" class="empty-state">
              <mat-icon>campaign</mat-icon>
              <p>Hiç kampanya yok. Hemen yeni bir kampanya oluşturun!</p>
            </div>
            
            <div class="campaign-card" *ngFor="let camp of campaigns" [class.paused]="camp.status === 'Paused' || camp.status === 'Draft'">
              
              <div class="camp-icon-box" [ngClass]="getTypeClass(camp.type)">
                <mat-icon>{{ getTypeIcon(camp.type) }}</mat-icon>
              </div>

              <div class="camp-content">
                <div class="camp-header">
                  <span class="camp-title">{{ camp.title }}</span>
                  <span class="status-badge" [ngClass]="getStatusClass(camp.status)">{{ getStatusLabel(camp.status) }}</span>
                </div>
                
                <span class="camp-desc">Hedef: <strong>{{ camp.targetAudience }}</strong></span>
                
                <div class="camp-progress-bar">
                  <div class="progress-fill" [style.width.%]="getSpentPercentage(camp.budget, camp.spent)" [ngClass]="getSpentColor(camp.budget, camp.spent)"></div>
                </div>

                <div class="camp-meta">
                  <span class="finance-info">
                    Harcanan: {{ camp.spent | currency:'TRY':'symbol':'1.0-0':'tr-TR' }} / {{ camp.budget | currency:'TRY':'symbol':'1.0-0':'tr-TR' }}
                  </span>
                  <span class="date-info">
                    Oluşturulma: {{ formatDate(camp.createdDate) }}
                  </span>
                </div>
              </div>

              <div class="camp-actions">
                <button mat-icon-button color="primary" (click)="openEditModal(camp)" matTooltip="Düzenle">
                  <mat-icon>edit</mat-icon>
                </button>
                <button mat-icon-button [color]="camp.status === 'Active' ? 'warn' : 'primary'" (click)="toggleStatus(camp.id)" [matTooltip]="camp.status === 'Active' ? 'Durdur' : 'Aktif Et'">
                  <mat-icon>{{ camp.status === 'Active' ? 'pause_circle' : 'play_circle' }}</mat-icon>
                </button>
                <button mat-icon-button color="warn" (click)="deleteCampaign(camp.id)" matTooltip="Sil">
                  <mat-icon>delete_outline</mat-icon>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- SAĞ PANEL: HIZLI KAMPANYA EKLE -->
        <div class="board-column add-panel">
          <div class="panel-header">
            <div class="title-with-icon">
              <mat-icon class="text-emerald-500">add_to_photos</mat-icon>
              <h3>Yeni Kampanya Oluştur</h3>
            </div>
          </div>
          
          <div class="form-container">
            <div class="form-group">
              <label>Kampanya Başlığı</label>
              <input type="text" [(ngModel)]="newCamp.title" placeholder="Örn: Yaz İndirimi E-postası">
            </div>

            <div class="form-group">
              <label>Hedef Kitle (Segment)</label>
              <input type="text" [(ngModel)]="newCamp.targetAudience" placeholder="Örn: Aktif Müşteriler">
            </div>

            <div class="form-row">
              <div class="form-group half">
                <label>Bütçe (₺)</label>
                <input type="number" [(ngModel)]="newCamp.budget" placeholder="0">
              </div>
              <div class="form-group half">
                <label>Tür</label>
                <select [(ngModel)]="newCamp.type">
                  <option value="Email">E-posta (Newsletter)</option>
                  <option value="SMS">SMS / MMS</option>
                  <option value="Ads">Google/Meta Reklamı</option>
                  <option value="SocialMedia">Sosyal Medya</option>
                  <option value="Automation">Otomasyon Senaryosu</option>
                </select>
              </div>
            </div>

            <button mat-flat-button color="primary" class="submit-btn" (click)="createCampaign()" [disabled]="!newCamp.title.trim() || newCamp.budget <= 0">
              <mat-icon>rocket_launch</mat-icon>
              Kampanyayı Başlat
            </button>
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .marketing-wrapper { padding: 16px 24px; height: calc(100vh - 64px); display: flex; flex-direction: column; overflow: hidden; background: #f8fafc; font-family: 'Inter', sans-serif;}
    .header-section { margin-bottom: 20px; flex-shrink: 0; }
    .page-title { font-size: 1.4rem; font-weight: 700; color: #1e293b; margin: 0; }
    .page-subtitle { font-size: 0.85rem; color: #64748b; margin-top: 4px; }
    
    /* İSTATİSTİKLER */
    .stats-row { display: flex; gap: 16px; margin-bottom: 20px; flex-shrink: 0; }
    .mini-stat-card { flex: 1; display: flex; align-items: center; justify-content: space-between; padding: 12px 20px; border-radius: 12px; border: 1px solid #e2e8f0; background: #ffffff; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
    .stat-total { border-left: 4px solid #3b82f6; }
    .stat-active { border-left: 4px solid #10b981; }
    .stat-budget { border-left: 4px solid #8b5cf6; }
    .stat-spent { border-left: 4px solid #f59e0b; }
    .stat-info { display: flex; flex-direction: column; gap: 4px; }
    .stat-title { font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; }
    .stat-value { font-size: 1.5rem; font-weight: 700; color: #1e293b; line-height: 1; }
    .stat-icon { font-size: 36px !important; width: 36px !important; height: 36px !important; opacity: 0.2; }
    .stat-total .stat-icon { color: #3b82f6; }
    .stat-active .stat-icon { color: #10b981; }
    .stat-budget .stat-icon { color: #8b5cf6; }
    .stat-spent .stat-icon { color: #f59e0b; }

    /* IZGARA VİTRİNİ */
    .split-board { display: grid; grid-template-columns: 2fr 1fr; gap: 24px; flex: 1; min-height: 0; }
    .board-column { background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); display: flex; flex-direction: column; overflow: hidden; }
    .panel-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid #f1f5f9; background: #fdfdfd; }
    .title-with-icon { display: flex; align-items: center; gap: 10px; }
    .title-with-icon h3 { font-size: 1rem; font-weight: 600; color: #334155; margin: 0; }
    .text-blue-500 { color: #3b82f6; }
    .text-emerald-500 { color: #10b981; }

    /* KAMPANYA LİSTESİ */
    .campaign-list { padding: 16px; display: flex; flex-direction: column; gap: 12px; overflow-y: auto; flex: 1; }
    .empty-state { padding: 40px 20px; text-align: center; color: #94a3b8; display: flex; flex-direction: column; align-items: center; gap: 12px; }
    .empty-state mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.5; }
    
    .campaign-card { display: flex; align-items: center; padding: 16px; border: 1px solid #e2e8f0; border-radius: 12px; background: #fdfdfd; transition: all 0.2s; gap: 16px;}
    .campaign-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); border-color: #cbd5e1; }
    .campaign-card.paused { opacity: 0.75; background: #f8fafc; }
    
    .camp-icon-box { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .camp-icon-box mat-icon { font-size: 24px; width: 24px; height: 24px; }
    
    .type-email { background: #dbeafe; color: #3b82f6; }
    .type-sms { background: #fee2e2; color: #ef4444; }
    .type-ads { background: #fef3c7; color: #d97706; }
    .type-social { background: #f3e8ff; color: #a855f7; }
    .type-automation { background: #ecfeff; color: #06b6d4; }

    .camp-content { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .camp-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
    .camp-title { font-size: 1rem; font-weight: 600; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    
    .status-badge { font-size: 0.65rem; padding: 3px 8px; border-radius: 12px; font-weight: 700; text-transform: uppercase; }
    .status-active { background: #dcfce7; color: #16a34a; }
    .status-paused { background: #f1f5f9; color: #64748b; }
    .status-draft { background: #fef3c7; color: #d97706; }
    .status-completed { background: #e0e7ff; color: #4338ca; }

    .camp-desc { font-size: 0.75rem; color: #64748b; margin-bottom: 12px; }
    
    .camp-progress-bar { width: 100%; height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden; margin-bottom: 6px; }
    .progress-fill { height: 100%; transition: width 0.3s ease; }
    .fill-good { background: #10b981; }
    .fill-warn { background: #f59e0b; }
    .fill-danger { background: #ef4444; }

    .camp-meta { display: flex; justify-content: space-between; font-size: 0.7rem; color: #94a3b8; }
    .finance-info { font-weight: 600; color: #475569; }
    .camp-actions { display: flex; gap: 4px; }

    /* YENİ KAMPANYA FORMU */
    .form-container { padding: 24px; display: flex; flex-direction: column; gap: 20px; overflow-y: auto;}
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group label { font-size: 0.8rem; font-weight: 600; color: #475569; }
    .form-group input, .form-group select { padding: 12px 16px; border: 1px solid #cbd5e1; border-radius: 8px; outline: none; font-size: 0.95rem; font-family: 'Inter', sans-serif; transition: border-color 0.2s; background: #fdfdfd; }
    .form-group input:focus, .form-group select:focus { border-color: #10b981; box-shadow: 0 0 0 3px rgba(16,185,129,0.1); background: #ffffff; }
    .form-row { display: flex; gap: 16px; }
    .half { flex: 1; }
    .submit-btn { padding: 26px !important; font-size: 1rem !important; border-radius: 12px !important; margin-top: 10px; background-color: #10b981 }

    /* İnce Scrollbar */
    .campaign-list::-webkit-scrollbar, .form-container::-webkit-scrollbar { width: 6px; }
    .campaign-list::-webkit-scrollbar-track, .form-container::-webkit-scrollbar-track { background: transparent; }
    .campaign-list::-webkit-scrollbar-thumb, .form-container::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
  `]
})
export class MarketingBoardComponent implements OnInit, OnDestroy {
  marketingService = inject(MarketingService);
  signalRService = inject(SignalRService);
  snackBar = inject(MatSnackBar);
  cdr = inject(ChangeDetectorRef);
  dialog = inject(MatDialog);

  campaigns: Campaign[] = [];
  stats: CampaignStats = { totalCampaigns: 0, activeCampaigns: 0, totalBudget: 0, totalSpent: 0 };
  
  newCamp = {
    title: '',
    targetAudience: '',
    budget: 0,
    type: 'Email'
  };

  private sub!: Subscription;

  ngOnInit() {
    this.loadCampaigns();
    this.loadStats();

    // SignalR entegrasyonu
    if (this.signalRService.notification$) {
      this.sub = this.signalRService.notification$.subscribe(() => {
        this.loadCampaigns();
        this.loadStats();
      });
    }
  }

  ngOnDestroy() {
    if (this.sub) this.sub.unsubscribe();
  }

  loadCampaigns() {
    this.marketingService.getCampaigns().subscribe({
      next: (res) => { this.campaigns = res; this.cdr.detectChanges(); },
      error: () => this.snackBar.open('Kampanyalar yüklenirken hata oluştu!', 'Kapat', {duration: 3000})
    });
  }

  loadStats() {
    this.marketingService.getStats().subscribe({
      next: (res) => { this.stats = res; this.cdr.detectChanges(); }
    });
  }

  createCampaign() {
    if (!this.newCamp.title.trim() || this.newCamp.budget <= 0) return;
    
    const partialCamp = {
      title: this.newCamp.title,
      type: this.newCamp.type,
      status: 'Active',
      budget: this.newCamp.budget,
      spent: 0,
      targetAudience: this.newCamp.targetAudience
    };

    this.marketingService.createCampaign(partialCamp).subscribe({
      next: () => {
        // Formu temizle
        this.newCamp = { title: '', targetAudience: '', budget: 0, type: 'Email' };
        this.snackBar.open('Kampanya başarıyla başlatıldı!', 'Kapat', {duration: 2000});
        this.loadCampaigns();
        this.loadStats();
      },
      error: () => this.snackBar.open('Hata oluştu!', 'Kapat', {duration: 3000})
    });
  }

  toggleStatus(id: string) {
    this.marketingService.toggleStatus(id).subscribe({
      next: () => {
        this.loadCampaigns();
        this.loadStats();
      }
    });
  }

  deleteCampaign(id: string) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Kampanyayı Sil',
        message: 'Kampanyayı silmek istediğinize emin misiniz?',
        confirmTitle: 'Sil',
        cancelTitle: 'Vazgeç'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if(result) {
        this.marketingService.deleteCampaign(id).subscribe({
          next: () => {
            this.snackBar.open('Kampanya iptal edildi.', 'Kapat', {duration: 2000});
            this.loadCampaigns();
            this.loadStats();
          }
        });
      }
    });
  }

  openEditModal(camp: Campaign) {
    const dialogRef = this.dialog.open(CampaignEditDialogComponent, {
      data: { ...camp },
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.marketingService.updateCampaign(result.id, result).subscribe({
          next: () => {
            this.snackBar.open('Kampanya güncellendi!', 'Kapat', {duration: 2000});
            this.loadCampaigns();
            this.loadStats();
          },
          error: () => this.snackBar.open('Güncelleme sırasında hata oluştu!', 'Kapat', {duration: 3000})
        });
      }
    });
  }

  // --- UI YARDIMCILARI ---


  getSpentPercentage(budget: number, spent: number): number {
    if (!budget || budget === 0) return 0;
    const p = (spent / budget) * 100;
    return p > 100 ? 100 : p;
  }

  getSpentColor(budget: number, spent: number): string {
    const p = this.getSpentPercentage(budget, spent);
    if (p < 50) return 'fill-good';
    if (p < 85) return 'fill-warn';
    return 'fill-danger';
  }

  getTypeIcon(type: string): string {
    if (type === 'Email') return 'email';
    if (type === 'SMS') return 'sms';
    if (type === 'Ads') return 'campaign';
    if (type === 'SocialMedia') return 'thumb_up';
    if (type === 'Automation') return 'smart_toy';
    return 'label';
  }

  getTypeClass(type: string): string {
    if (type === 'Email') return 'type-email';
    if (type === 'SMS') return 'type-sms';
    if (type === 'Ads') return 'type-ads';
    if (type === 'SocialMedia') return 'type-social';
    if (type === 'Automation') return 'type-automation';
    return 'type-email';
  }

  getStatusLabel(status: string): string {
    if (status === 'Active') return 'Yayında';
    if (status === 'Paused') return 'Durduruldu';
    if (status === 'Draft') return 'Taslak';
    if (status === 'Completed') return 'Tamamlandı';
    return status;
  }

  getStatusClass(status: string): string {
    if (status === 'Active') return 'status-active';
    if (status === 'Paused') return 'status-paused';
    if (status === 'Draft') return 'status-draft';
    if (status === 'Completed') return 'status-completed';
    return 'status-draft';
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}
