import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialModule } from '../../../shared/material.module';
import { MatDialog } from '@angular/material/dialog';
import { CustomerFormComponent } from '../customer-form/customer-form.component';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CustomerService, Customer } from '../../../core/services/customer.service';
import { MatTableDataSource } from '@angular/material/table';

@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [CommonModule, MaterialModule],
  templateUrl: './customer-list.component.html',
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

  // ➕ YENİ MÜŞTERİ EKLEME
  openAddCustomerDialog(): void {
    const dialogRef = this.dialog.open(CustomerFormComponent, {
      width: '400px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.customerService.createCustomer(result).subscribe({
          next: () => {
            this.snackBar.open('✅ Müşteri başarıyla kaydedildi.', 'Kapat', { duration: 3000 });
            this.loadCustomers();
          },
          error: (err) => this.showError('Müşteri eklenirken hata oluştu.')
        });
      }
    });
  }

  // 📝 MÜŞTERİ DÜZENLEME (Update)
  openEditCustomerDialog(customer: Customer): void {
    const dialogRef = this.dialog.open(CustomerFormComponent, {
      width: '400px',
      disableClose: true,
      data: customer // 👈 Mevcut veriyi forma gönderiyoruz
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && customer.id) {
        this.customerService.updateCustomer(customer.id, result).subscribe({
          next: () => {
            this.snackBar.open('✅ Müşteri bilgileri güncellendi.', 'Kapat', { duration: 3000 });
            this.loadCustomers();
          },
          error: (err) => this.showError('Güncelleme sırasında hata oluştu.')
        });
      }
    });
  }

  // 🗑️ MÜŞTERİ SİLME (Delete)
  deleteCustomer(id: string | undefined): void {
    if (!id) return;

    if (confirm('Bu müşteriyi silmek istediğinize emin misiniz?')) {
      this.customerService.deleteCustomer(id).subscribe({
        next: () => {
          this.snackBar.open('🗑️ Müşteri başarıyla silindi.', 'Kapat', { duration: 3000 });
          this.loadCustomers();
        },
        error: (err) => this.showError('Silme işlemi başarısız oldu.')
      });
    }
  }

  private showError(message: string): void {
    this.snackBar.open(`❌ ${message}`, 'Kapat', { duration: 3000 });
  }
}