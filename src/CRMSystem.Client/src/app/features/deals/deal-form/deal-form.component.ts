import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MaterialModule } from '../../../shared/material.module';

@Component({
  selector: 'app-deal-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MaterialModule, MatDialogModule],
  template: `
    <div class="dialog-header">
      <h2 mat-dialog-title>
        <mat-icon>{{ isEditMode ? 'edit' : 'add_business' }}</mat-icon>
        {{ isEditMode ? 'Fırsatı Düzenle' : 'Yeni Fırsat Oluştur' }}
      </h2>
      <button mat-icon-button (click)="onCancel()" class="close-btn" tabindex="-1">
        <mat-icon>close</mat-icon>
      </button>
    </div>

    <mat-dialog-content class="dialog-content">
      <form [formGroup]="dealForm" class="form-container">
        
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Fırsat Başlığı</mat-label>
          <input matInput formControlName="title" placeholder="Örn: ABC Yazılım ERP Projesi">
          <mat-icon matPrefix>title</mat-icon>
          <mat-error *ngIf="dealForm.get('title')?.hasError('required')">Fırsat başlığı zorunludur.</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Tutar (₺)</mat-label>
          <input matInput type="number" formControlName="value" placeholder="Örn: 150000">
          <mat-icon matPrefix>payments</mat-icon>
          <mat-error *ngIf="dealForm.get('value')?.hasError('required')">Tutar zorunludur.</mat-error>
          <mat-error *ngIf="dealForm.get('value')?.hasError('min')">Tutar en az 1 ₺ olmalıdır.</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Aşama</mat-label>
          <mat-select formControlName="stage">
            <mat-option value="Prospecting">İlgilenenler</mat-option>
            <mat-option value="Qualification">Değerlendirme</mat-option>
            <mat-option value="Proposal">Teklif</mat-option>
            <mat-option value="Negotiation">Müzakere</mat-option>
          </mat-select>
          <mat-icon matPrefix>flag</mat-icon>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Tahmini Kapanış Tarihi</mat-label>
          <input matInput type="date" formControlName="expectedCloseDate">
          <mat-icon matPrefix>event</mat-icon>
          <mat-error *ngIf="dealForm.get('expectedCloseDate')?.hasError('required')">Tarih zorunludur.</mat-error>
        </mat-form-field>

      </form>
    </mat-dialog-content>

    <mat-dialog-actions class="dialog-actions">
      <button mat-button (click)="onCancel()" class="cancel-btn">İptal Et</button>
      <button mat-flat-button (click)="onSubmit()" [disabled]="dealForm.invalid" class="save-btn">
        <mat-icon>{{ isEditMode ? 'save' : 'add_business' }}</mat-icon>
        {{ isEditMode ? 'Değişiklikleri Kaydet' : 'Fırsat Oluştur' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px;
      background-color: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
    }
    h2[mat-dialog-title] {
      padding: 0 !important;
      margin: 0 !important;
      font-size: 1.15rem !important;
      font-weight: 600 !important;
      color: #1e293b !important;
      display: flex !important;
      align-items: center;
      gap: 10px;
    }
    h2[mat-dialog-title] mat-icon { color: #3b82f6; }
    .close-btn { color: #94a3b8; }
    .close-btn:hover { color: #ef4444; background: #fee2e2; }
    
    .dialog-content { padding: 24px !important; }
    .form-container { display: flex; flex-direction: column; gap: 4px; margin-top: 8px; }
    .full-width { width: 100%; }
    
    ::ng-deep .mat-mdc-text-field-wrapper { border-radius: 8px !important; }
    ::ng-deep .deal-form-dialog mat-form-field mat-icon { color: #94a3b8; margin-right: 8px; }
    
    .dialog-actions {
      padding: 16px 24px !important;
      border-top: 1px solid #e2e8f0;
      background-color: #f8fafc;
      justify-content: flex-end;
      gap: 12px;
      margin: 0 !important;
    }
    .cancel-btn { color: #64748b; font-weight: 500; border-radius: 8px; }
    .save-btn {
      border-radius: 8px;
      padding: 0 20px;
      font-weight: 600;
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      color: #fff;
    }
    .save-btn:disabled { opacity: 0.5; }
    .save-btn mat-icon { margin-right: 4px; font-size: 18px; height: 18px; width: 18px; }
  `]
})
export class DealFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  public dialogRef = inject(MatDialogRef<DealFormComponent>);
  public data = inject(MAT_DIALOG_DATA, { optional: true });

  dealForm!: FormGroup;
  isEditMode = false;

  ngOnInit(): void {
    // Varsayılan tarih: bugünden 30 gün sonra
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() + 30);
    const dateStr = defaultDate.toISOString().split('T')[0]; // YYYY-MM-DD formatı

    this.dealForm = this.fb.group({
      title: ['', Validators.required],
      value: [null, [Validators.required, Validators.min(1)]],
      stage: ['Prospecting', Validators.required],
      expectedCloseDate: [dateStr, Validators.required],
      customerId: ['00000000-0000-0000-0000-000000000000']
    });

    // Edit mode: pre-fill form with existing deal
    if (this.data) {
      this.isEditMode = true;
      const closeDateStr = this.data.expectedCloseDate
        ? new Date(this.data.expectedCloseDate).toISOString().split('T')[0]
        : dateStr;
      this.dealForm.patchValue({
        title: this.data.title,
        value: this.data.value,
        stage: this.data.stage,
        expectedCloseDate: closeDateStr,
        customerId: this.data.customerId || '00000000-0000-0000-0000-000000000000'
      });
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onSubmit(): void {
    if (this.dealForm.valid) {
      const formVal = this.dealForm.value;
      // Tarihi ISO formatına çevir (backend DateTime beklediği için)
      const result = {
        ...formVal,
        expectedCloseDate: new Date(formVal.expectedCloseDate).toISOString()
      };
      this.dialogRef.close(result);
    }
  }
}
