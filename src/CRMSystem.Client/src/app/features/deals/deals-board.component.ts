import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialModule } from '../../shared/material.module';
import { DragDropModule, CdkDragDrop, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { DealService, Deal, DealColumn } from '../../core/services/deal.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { DealFormComponent } from './deal-form/deal-form.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-deals-board',
  standalone: true,
  imports: [CommonModule, MaterialModule, DragDropModule],
  template: `
    <div class="kanban-page">
      <!-- HEADER -->
      <div class="kanban-header">
        <div class="header-left">
          <h2 class="page-title">Fırsatlar Panosu</h2>
          <span class="header-subtitle">{{ totalDeals }} fırsat · {{ totalValue | number:'1.0-0' }} ₺ toplam değer</span>
        </div>
        <button mat-flat-button class="add-deal-btn" (click)="openAddDealDialog()">
          <mat-icon>add</mat-icon> Yeni Fırsat
        </button>
      </div>

      <!-- KANBAN BOARD -->
      <div class="kanban-board">
        <div class="kanban-column" *ngFor="let column of columns">
          
          <!-- Sütun Başlığı -->
          <div class="column-header">
            <div class="column-title-row">
              <mat-icon class="column-icon" [style.color]="column.color">{{ column.icon }}</mat-icon>
              <span class="column-title">{{ column.displayName }}</span>
              <span class="column-count" [style.background]="column.color + '20'" [style.color]="column.color">
                {{ column.deals.length }}
              </span>
            </div>
            <span class="column-value">{{ getColumnTotal(column) | number:'1.0-0' }} ₺</span>
          </div>

          <!-- Sürüklenebilir Kart Listesi -->
          <div class="card-list"
               cdkDropList
               [id]="column.stage"
               [cdkDropListData]="column.deals"
               [cdkDropListConnectedTo]="getConnectedStages(column.stage)"
               (cdkDropListDropped)="onDrop($event)">
            
            <div class="deal-card" 
                 *ngFor="let deal of column.deals" 
                 cdkDrag
                 [cdkDragData]="deal">
              
              <!-- Sürükleme Yer Tutucusu -->
              <div class="drag-placeholder" *cdkDragPlaceholder></div>
              
              <div class="card-top">
                <span class="deal-title">{{ deal.title }}</span>
                <button mat-icon-button class="card-menu-btn" [matMenuTriggerFor]="dealMenu">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #dealMenu="matMenu">
                  <button mat-menu-item (click)="openEditDealDialog(deal, column)">
                    <mat-icon style="color: #3b82f6;">edit</mat-icon>
                    <span>Düzenle</span>
                  </button>
                  <button mat-menu-item (click)="deleteDeal(deal)">
                    <mat-icon style="color: #ef4444;">delete</mat-icon>
                    <span>Sil</span>
                  </button>
                </mat-menu>
              </div>
              
              <div class="card-details">
                <div class="deal-value">
                  <mat-icon class="detail-icon">payments</mat-icon>
                  <span>{{ deal.value | number:'1.0-0' }} ₺</span>
                </div>
                <div class="deal-date">
                  <mat-icon class="detail-icon">event</mat-icon>
                  <span>{{ formatDate(deal.expectedCloseDate) }}</span>
                </div>
              </div>

              <div class="card-footer">
                <span class="stage-pill" 
                      [style.background]="column.color + '15'" 
                      [style.color]="column.color"
                      [style.borderColor]="column.color + '30'">
                  {{ column.displayName }}
                </span>
              </div>
            </div>

            <!-- Boş Sütun Mesajı -->
            <div class="empty-column" *ngIf="column.deals.length === 0">
              <mat-icon style="opacity: 0.3; font-size: 24px; height: 24px; width: 24px;">inbox</mat-icon>
              <span>Fırsat yok</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    /* 🎨 SAYFA */
    .kanban-page {
      padding: 20px 28px;
      height: calc(100vh - 0px);
      display: flex;
      flex-direction: column;
      font-family: 'Inter', 'Roboto', sans-serif;
      overflow: hidden;
    }

    /* 🎨 HEADER */
    .kanban-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      flex-shrink: 0;
    }
    .header-left { display: flex; flex-direction: column; gap: 4px; }
    .page-title { font-size: 1.4rem; font-weight: 700; color: #1e293b; margin: 0; }
    .header-subtitle { font-size: 0.8rem; color: #94a3b8; font-weight: 500; }
    .add-deal-btn {
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      color: #fff;
      border-radius: 10px;
      padding: 0 24px;
      height: 42px;
      font-weight: 600;
      font-size: 0.85rem;
      box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
      transition: all 0.2s;
    }
    .add-deal-btn:hover { box-shadow: 0 6px 20px rgba(59, 130, 246, 0.4); transform: translateY(-1px); }
    .add-deal-btn mat-icon { margin-right: 4px; font-size: 20px; height: 20px; width: 20px; }

    /* 🎨 KANBAN BOARD */
    .kanban-board {
      display: flex;
      gap: 16px;
      flex: 1;
      overflow-x: auto;
      overflow-y: hidden;
      padding-bottom: 8px;
    }

    /* 🎨 SÜTUNLAR */
    .kanban-column {
      min-width: 280px;
      max-width: 320px;
      flex: 1;
      display: flex;
      flex-direction: column;
      background: #f8fafc;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
    }

    .column-header {
      padding: 16px;
      border-bottom: 1px solid #e2e8f0;
      flex-shrink: 0;
    }
    .column-title-row { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
    .column-icon { font-size: 18px; height: 18px; width: 18px; }
    .column-title { font-size: 0.82rem; font-weight: 700; color: #334155; text-transform: uppercase; letter-spacing: 0.3px; }
    .column-count {
      font-size: 0.65rem;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 10px;
      margin-left: auto;
    }
    .column-value { font-size: 0.72rem; color: #94a3b8; font-weight: 500; }

    /* 🎨 KART LİSTESİ (Sürüklenebilir Alan) */
    .card-list {
      flex: 1;
      overflow-y: auto;
      padding: 12px;
      min-height: 120px;
    }

    /* 🎨 DEAL KARTLARI */
    .deal-card {
      background: #ffffff;
      border-radius: 10px;
      padding: 14px;
      margin-bottom: 10px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.06);
      cursor: grab;
      transition: box-shadow 0.2s, transform 0.15s;
    }
    .deal-card:hover {
      box-shadow: 0 4px 12px rgba(0,0,0,0.08), 0 2px 4px rgba(0,0,0,0.04);
      transform: translateY(-1px);
    }
    .deal-card:active { cursor: grabbing; }

    /* CDK Sürükleme Efektleri */
    .cdk-drag-preview {
      box-shadow: 0 8px 28px rgba(0,0,0,0.15) !important;
      border-radius: 10px;
      opacity: 0.95;
      transform: rotate(2deg);
    }
    .drag-placeholder {
      background: rgba(59, 130, 246, 0.08);
      border: 2px dashed #3b82f6;
      border-radius: 10px;
      min-height: 80px;
      margin-bottom: 10px;
      transition: all 0.2s;
    }
    .cdk-drag-animating { transition: transform 300ms cubic-bezier(0, 0, 0.2, 1); }
    .card-list.cdk-drop-list-dragging .deal-card:not(.cdk-drag-placeholder) {
      transition: transform 250ms;
    }

    .card-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
    .deal-title { font-size: 0.82rem; font-weight: 600; color: #1e293b; line-height: 1.3; flex: 1; }
    .card-menu-btn { width: 28px; height: 28px; }
    ::ng-deep .card-menu-btn .mat-icon { font-size: 16px; color: #94a3b8; }

    .card-details { display: flex; flex-direction: column; gap: 6px; margin-bottom: 10px; }
    .deal-value, .deal-date { display: flex; align-items: center; gap: 6px; font-size: 0.75rem; color: #64748b; }
    .deal-value { font-weight: 600; color: #1e293b; }
    .detail-icon { font-size: 14px; height: 14px; width: 14px; color: #94a3b8; }

    .card-footer { display: flex; align-items: center; }
    .stage-pill {
      font-size: 0.65rem;
      font-weight: 600;
      padding: 3px 10px;
      border-radius: 6px;
      border: 1px solid;
    }

    .empty-column {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 32px 16px;
      color: #94a3b8;
      font-size: 0.75rem;
    }
  `]
})
export class DealsBoardComponent implements OnInit {
  private dealService = inject(DealService);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private cdr = inject(ChangeDetectorRef);

  totalDeals = 0;
  totalValue = 0;

  columns: DealColumn[] = [
    { stage: 'Prospecting', displayName: 'İlgilenenler', icon: 'person_search', color: '#6366f1', deals: [] },
    { stage: 'Qualification', displayName: 'Değerlendirme', icon: 'fact_check', color: '#f59e0b', deals: [] },
    { stage: 'Proposal', displayName: 'Teklif', icon: 'description', color: '#3b82f6', deals: [] },
    { stage: 'Negotiation', displayName: 'Müzakere', icon: 'handshake', color: '#8b5cf6', deals: [] },
    { stage: 'ClosedWon', displayName: 'Kazanılan', icon: 'emoji_events', color: '#10b981', deals: [] },
    { stage: 'ClosedLost', displayName: 'Kaybedilen', icon: 'block', color: '#ef4444', deals: [] },
  ];

  ngOnInit(): void {
    this.loadDeals();
  }

  loadDeals(): void {
    this.dealService.getAll().subscribe({
      next: (deals: Deal[]) => {
        // Tüm sütunları temizle
        this.columns.forEach(col => col.deals = []);

        // Fırsatları ilgili sütunlara dağıt
        deals.forEach(deal => {
          const column = this.columns.find(c => c.stage === deal.stage);
          if (column) {
            column.deals.push(deal);
          }
        });

        this.totalDeals = deals.length;
        this.totalValue = deals.reduce((sum, d) => sum + d.value, 0);
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Fırsatlar yüklenemedi:', err)
    });
  }

  getConnectedStages(currentStage: string): string[] {
    return this.columns.filter(c => c.stage !== currentStage).map(c => c.stage);
  }

  getColumnTotal(column: DealColumn): number {
    return column.deals.reduce((sum, d) => sum + d.value, 0);
  }

  onDrop(event: CdkDragDrop<Deal[]>): void {
    if (event.previousContainer === event.container) {
      // Aynı sütun içinde sıralama değişimi
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      // Farklı sütuna taşıma
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex
      );

      // API'ye aşama güncelleme isteği at
      const deal = event.container.data[event.currentIndex];
      const newStage = event.container.id;

      this.dealService.updateStage(deal.id, newStage).subscribe({
        next: () => {
          deal.stage = newStage;
          this.snackBar.open(`✅ ${deal.title} aşaması güncellendi.`, 'Tamam', { duration: 2500 });
          this.recalculateTotals();
        },
        error: () => {
          // Hata olursa geri al
          transferArrayItem(
            event.container.data,
            event.previousContainer.data,
            event.currentIndex,
            event.previousIndex
          );
          this.snackBar.open('❌ Aşama güncellenemedi!', 'Kapat', { duration: 3000 });
        }
      });
    }
  }

  openAddDealDialog(): void {
    const dialogRef = this.dialog.open(DealFormComponent, { width: '440px', disableClose: true });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.dealService.create(result).subscribe({
          next: () => {
            this.snackBar.open('✅ Fırsat başarıyla oluşturuldu.', 'Tamam', { duration: 2500 });
            this.loadDeals();
          },
          error: () => this.snackBar.open('❌ Fırsat oluşturulamadı!', 'Kapat', { duration: 3000 })
        });
      }
    });
  }

  openEditDealDialog(deal: Deal, column: DealColumn): void {
    const dialogRef = this.dialog.open(DealFormComponent, {
      width: '440px',
      disableClose: true,
      data: deal
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.dealService.update(deal.id, result).subscribe({
          next: () => {
            this.snackBar.open('✅ Fırsat başarıyla güncellendi.', 'Tamam', { duration: 2500 });
            this.loadDeals();
          },
          error: () => this.snackBar.open('❌ Güncelleme başarısız!', 'Kapat', { duration: 3000 })
        });
      }
    });
  }

  deleteDeal(deal: Deal): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Fırsatı Sil',
        message: `"${deal.title}" fırsatını silmek istediğinize emin misiniz?`,
        confirmTitle: 'Sil',
        cancelTitle: 'Vazgeç'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.dealService.delete(deal.id).subscribe({
          next: () => {
            this.snackBar.open('✅ Fırsat silindi.', 'Tamam', { duration: 2500 });
            this.loadDeals();
          },
          error: () => this.snackBar.open('❌ Silme işlemi başarısız!', 'Kapat', { duration: 3000 })
        });
      }
    });
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  private recalculateTotals(): void {
    let total = 0;
    let count = 0;
    this.columns.forEach(col => {
      count += col.deals.length;
      total += col.deals.reduce((sum, d) => sum + d.value, 0);
    });
    this.totalDeals = count;
    this.totalValue = total;
  }
}
