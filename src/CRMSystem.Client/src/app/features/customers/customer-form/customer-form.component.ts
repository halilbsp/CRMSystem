import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MaterialModule } from '../../../shared/material.module';

@Component({
  selector: 'app-customer-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MaterialModule, MatDialogModule],
  templateUrl: './customer-form.component.html',
  styles: [`
    /* 🌟 FORM PENCERESİ BAŞLIK TASARIMI */
    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px;
      background-color: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      border-radius: 8px 8px 0 0;
    }
    ::ng-deep .mdc-dialog__title {
      padding: 0 !important;
      margin: 0 !important;
      font-size: 1.25rem !important;
      font-weight: 600 !important;
      color: #1e293b !important;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .mdc-dialog__title mat-icon { color: #3b82f6; }
    .close-btn { color: #94a3b8; }
    .close-btn:hover { color: #ef4444; background: #fee2e2; }
    
    /* 🌟 FORM İÇERİK ALANI */
    .dialog-content { padding: 24px !important; }
    .form-container { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
    .full-width { width: 100%; }
    
    /* Modern Input Görünümü */
    ::ng-deep .mat-mdc-text-field-wrapper { border-radius: 8px !important; }
    ::ng-deep mat-form-field mat-icon { color: #94a3b8; margin-right: 8px; }
    
    /* 🌟 ALT BUTONLAR (İptal ve Kaydet) */
    .dialog-actions {
      padding: 16px 24px !important;
      border-top: 1px solid #e2e8f0;
      background-color: #f8fafc;
      border-radius: 0 0 8px 8px;
      justify-content: flex-end;
      gap: 12px;
      margin: 0 !important;
    }
    .cancel-btn { color: #64748b; font-weight: 500; border-radius: 8px; }
    .save-btn { border-radius: 8px; padding: 0 20px; font-weight: 600; display: flex; align-items: center; }
  `]
})
export class CustomerFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  public dialogRef = inject(MatDialogRef<CustomerFormComponent>);
  
  // Tablodan gelen veri (Düzenleme modundaysak dolu gelir)
  public data = inject(MAT_DIALOG_DATA, { optional: true });

  customerForm: FormGroup = this.fb.group({
    name: ['', Validators.required],
    company: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    status: ['Aktif', Validators.required],
    segment: ['Bireysel', Validators.required]
    
  });

  ngOnInit(): void {
    if (this.data) {
      this.customerForm.patchValue(this.data);
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onSubmit(): void {
    if (this.customerForm.valid) {
      this.dialogRef.close(this.customerForm.value);
    }
  }
}