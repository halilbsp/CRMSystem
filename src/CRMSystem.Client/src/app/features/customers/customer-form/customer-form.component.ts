import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MaterialModule } from '../../../shared/material.module';

@Component({
  selector: 'app-customer-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MaterialModule],
  templateUrl: './customer-form.component.html',
  styles: [`
    .dialog-title { margin-bottom: 15px; color: #3f51b5; display: flex; align-items: center; gap: 8px; }
    .form-container { display: flex; flex-direction: column; gap: 10px; min-width: 350px; margin-top: 10px;}
    .full-width { width: 100%; }
    .dialog-actions { justify-content: flex-end; padding-top: 15px; }
  `]
})
export class CustomerFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  public dialogRef = inject(MatDialogRef<CustomerFormComponent>);
  
  // 🌟 SİHİRLİ DOKUNUŞ: Eğer tablo üzerinden veri gönderildiyse bunu yakalıyoruz!
  public data = inject(MAT_DIALOG_DATA, { optional: true }); 

  customerForm: FormGroup = this.fb.group({
    name: ['', Validators.required],
    company: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    status: ['Aktif', Validators.required]
  });

  ngOnInit(): void {
    // 🌟 Eğer data doluysa (yani düzenle butonuna basıldıysa), formu bu verilerle doldur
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