import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialModule } from '../../../shared/material.module';
import { MatDialog } from '@angular/material/dialog';
import { CustomerFormComponent } from '../customer-form/customer-form.component';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CustomerService, Customer } from '../../../core/services/customer.service';
import { MatTableDataSource } from '@angular/material/table';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [CommonModule, MaterialModule],
  template: `
    <div class="page-container">
      
      <div class="page-header">
        <h1 class="page-title">Müşteriler</h1>
        <div class="header-actions">
          
          <button mat-stroked-button color="primary" (click)="exportToExcel()" class="export-btn">
            <mat-icon>download</mat-icon>
            Excel İndir
          </button>

          <button mat-flat-button color="primary" (click)="openAddCustomerDialog()">
            <mat-icon>add</mat-icon>
            Yeni Müşteri Ekle
          </button>

        </div>
      </div>

      <mat-card class="table-card">
        
        <div class="search-header">
          <mat-form-field appearance="outline" class="filter-field">
            <mat-icon matPrefix class="filter-icon">search</mat-icon>
            <input matInput (keyup)="applyFilter($event)" placeholder="İsim, şirket veya e-posta ara...">
          </mat-form-field>
        </div>

        <table mat-table [dataSource]="dataSource">
          
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef> Müşteri Adı </th>
            <td mat-cell *matCellDef="let element" class="fw-500"> {{element.name}} </td>
          </ng-container>

          <ng-container matColumnDef="company">
            <th mat-header-cell *matHeaderCellDef> Şirket </th>
            <td mat-cell *matCellDef="let element"> {{element.company}} </td>
          </ng-container>

          <ng-container matColumnDef="email">
            <th mat-header-cell *matHeaderCellDef> E-posta </th>
            <td mat-cell *matCellDef="let element"> {{element.email}} </td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef> Durum </th>
            <td mat-cell *matCellDef="let element">
              <span class="status-badge" [ngClass]="element.status === 'Aktif' ? 'status-active' : 'status-passive'">
                {{element.status}}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef style="text-align: right;"> İşlemler </th>
            <td mat-cell *matCellDef="let element" style="text-align: right;">
              <button mat-icon-button class="action-btn" (click)="openEditCustomerDialog(element)" matTooltip="Düzenle">
                <mat-icon>edit</mat-icon>
              </button>
              <button mat-icon-button class="action-btn delete-btn" (click)="deleteCustomer(element.id)" matTooltip="Sil">
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
          
          <tr class="mat-row" *matNoDataRow>
            <td class="mat-cell" colspan="5" style="text-align: center; padding: 32px; color: #64748b;">
              Aradığınız kritere uygun müşteri bulunamadı.
            </td>
          </tr>
        </table>
      </mat-card>
    </div>
  `,
  styles: [`
    /* 🌟 SAYFA VE KART TASARIMI */
    .page-container { padding: 24px 32px; height: calc(100vh - 64px); overflow-y: auto; font-family: 'Inter', 'Roboto', sans-serif; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .page-title { font-size: 1.5rem; font-weight: 700; color: #1e293b; margin: 0; letter-spacing: -0.5px; }
    .header-actions { display: flex; gap: 12px; }
    .export-btn { background-color: #ffffff; }
    
    .table-card { 
      border-radius: 12px; 
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05), 0 2px 4px -1px rgba(0,0,0,0.03) !important; 
      border: 1px solid #e2e8f0; 
      background: #ffffff;
      overflow: hidden; 
      padding: 0 !important;
    }
    
    /* 🔍 YENİ: AYDINLIK TEMA ARAMA KUTUSU (.filter-field) */
    .search-header { padding: 20px 24px 0 24px; background: #ffffff; }
    ::ng-deep .filter-field { width: 100%; max-width: 350px; }
    ::ng-deep .filter-field .mdc-text-field--outlined { background-color: #f8fafc !important; border-radius: 8px !important; }
    ::ng-deep .filter-field .mat-mdc-form-field-input-control { color: #1e293b !important; font-size: 0.9rem !important; }
    ::ng-deep .filter-field .mat-mdc-form-field-input-control::placeholder { color: #94a3b8 !important; }
    ::ng-deep .filter-field .mdc-notched-outline__leading,
    ::ng-deep .filter-field .mdc-notched-outline__notch,
    ::ng-deep .filter-field .mdc-notched-outline__trailing { border-color: #e2e8f0 !important; transition: border-color 0.2s; }
    ::ng-deep .filter-field.mat-focused .mdc-notched-outline__leading,
    ::ng-deep .filter-field.mat-focused .mdc-notched-outline__notch,
    ::ng-deep .filter-field.mat-focused .mdc-notched-outline__trailing { border-color: #3b82f6 !important; border-width: 2px !important; }
    .filter-icon { color: #64748b !important; margin-right: 8px; }

    /* 🌟 TABLO TASARIMI */
    table { width: 100%; }
    th.mat-header-cell { font-weight: 600; color: #64748b; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.5px; background-color: #f8fafc; padding: 16px 24px; border-bottom: 1px solid #e2e8f0; }
    td.mat-cell { padding: 16px 24px; color: #334155; font-size: 0.9rem; border-bottom: 1px solid #f1f5f9; }
    .fw-500 { font-weight: 500; color: #0f172a !important; }
    tr.mat-row:hover { background-color: #f8fafc; transition: background-color 0.2s ease; }
    
    /* 🌟 DURUM ROZETLERİ (BADGES) */
    .status-badge { padding: 6px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 600; display: inline-block; }
    .status-active { background-color: #dcfce7; color: #16a34a; }
    .status-passive { background-color: #fee2e2; color: #dc2626; }
    
    /* 🌟 İŞLEM BUTONLARI */
    .action-btn { color: #94a3b8; transition: color 0.2s; }
    .action-btn:hover { color: #3b82f6; }
    .delete-btn:hover { color: #ef4444; }
  `]
})
export class CustomerListComponent implements OnInit {
  displayedColumns: string[] = ['name', 'company', 'email', 'status', 'actions'];
  dataSource = new MatTableDataSource<Customer>([]);

  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private customerService = inject(CustomerService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.customerService.getCustomers().subscribe({
      next: (data) => {
        this.dataSource.data = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Veri çekme hatası:', err)
    });
  }

  // 🌟 ARAMA KUTUSU (Filtreleme)
  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  // 📊 YENİ: EXCEL (CSV) ÇIKTISI ALMA FONKSİYONU
  exportToExcel(): void {
    // Ekranda filtreli hali varsa sadece onları, yoksa hepsini al
    const dataToExport = this.dataSource.filteredData;

    if (!dataToExport || dataToExport.length === 0) {
      this.showError('Dışa aktarılacak müşteri bulunamadı.');
      return;
    }

    // CSV Başlıkları
    const headers = ['Müşteri Adı', 'Şirket', 'E-posta', 'Durum', 'Segment'];
    const csvRows = [];
    csvRows.push(headers.join(','));

    // Verileri formatla
    for (const row of dataToExport) {
      const values = [
        `"${row.name || ''}"`,
        `"${row.company || ''}"`,
        `"${row.email || ''}"`,
        `"${row.status || ''}"`,
        `"${row.segment || ''}"` // Eğer segment bilginiz varsa eklenecek
      ];
      csvRows.push(values.join(','));
    }

    // Excel'in Türkçe karakterleri tanıması için UTF-8 BOM (\ufeff) ekliyoruz
    const csvData = new Blob(['\ufeff' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const csvUrl = URL.createObjectURL(csvData);

    // Arkaplanda gizli bir link oluşturup indirme işlemini tetikliyoruz
    const hiddenLink = document.createElement('a');
    hiddenLink.href = csvUrl;
    hiddenLink.target = '_blank';
    hiddenLink.download = `Musteriler_Listesi_${new Date().toLocaleDateString('tr-TR')}.csv`;
    hiddenLink.click();

    this.showSuccess('Excel (CSV) başarıyla indirildi.');
  }

  openAddCustomerDialog(): void {
    const dialogRef = this.dialog.open(CustomerFormComponent, { width: '400px', disableClose: true });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.customerService.createCustomer(result).subscribe({
          next: () => { this.showSuccess('Müşteri başarıyla kaydedildi.'); this.loadCustomers(); },
          error: () => this.showError('Müşteri eklenirken hata oluştu.')
        });
      }
    });
  }

  openEditCustomerDialog(customer: Customer): void {
    const dialogRef = this.dialog.open(CustomerFormComponent, { width: '400px', disableClose: true, data: customer });
    dialogRef.afterClosed().subscribe(result => {
      if (result && customer.id) {
        this.customerService.updateCustomer(customer.id, result).subscribe({
          next: () => { this.showSuccess('Müşteri bilgileri güncellendi.'); this.loadCustomers(); },
          error: () => this.showError('Güncelleme sırasında hata oluştu.')
        });
      }
    });
  }

  deleteCustomer(id: string | undefined): void {
    if (!id) return;
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Müşteriyi Sil',
        message: 'Bu müşteriyi sistemden silmek istediğinize emin misiniz?',
        confirmTitle: 'Sil',
        cancelTitle: 'Vazgeç'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.customerService.deleteCustomer(id).subscribe({
          next: () => { this.showSuccess('Müşteri başarıyla silindi.'); this.loadCustomers(); },
          error: () => this.showError('Silme işlemi başarısız oldu.')
        });
      }
    });
  }

  private showSuccess(message: string): void {
    this.snackBar.open(`✅ ${message}`, 'Kapat', { duration: 3000, panelClass: ['success-snackbar'] });
  }

  private showError(message: string): void {
    this.snackBar.open(`❌ ${message}`, 'Kapat', { duration: 3000, panelClass: ['error-snackbar'] });
  }
}