import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../material.module';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmTitle: string;
  cancelTitle: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, MaterialModule],
  template: `
    <div class="dialog-container">
      <h2 mat-dialog-title class="dialog-title">
        {{ data.title }}
      </h2>
      
      <mat-dialog-content class="dialog-content">
        <p [innerHTML]="data.message"></p>
      </mat-dialog-content>
      
      <mat-dialog-actions align="end" class="dialog-actions">
        <!-- İptal: Gri -->
        <button mat-stroked-button (click)="onDismiss()" class="btn-cancel">
          {{ data.cancelTitle || 'İptal' }}
        </button>
        <!-- Onayla: Kırmızı -->
        <button mat-flat-button color="warn" (click)="onConfirm()" class="btn-confirm">
          <mat-icon style="font-size: 18px; width: 18px; height: 18px; margin-right: 4px;">warning</mat-icon>
          {{ data.confirmTitle || 'Eminim' }}
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container { padding: 12px 0 0 0; font-family: 'Inter', 'Roboto', sans-serif; }
    .dialog-title { font-weight: 700; color: #1e293b; font-size: 1.25rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 0; }
    .dialog-content { font-size: 0.95rem; color: #475569; padding: 24px 24px !important; line-height: 1.5; }
    .dialog-actions { border-top: 1px solid #f1f5f9; padding: 16px 24px; margin-bottom: 0; }
    .btn-cancel { border-color: #cbd5e1; color: #475569; font-weight: 500; height: 40px; }
    .btn-confirm { font-weight: 600; height: 40px; display: flex; align-items: center; }
  `]
})
export class ConfirmDialogComponent {
  
  constructor(
    public dialogRef: MatDialogRef<ConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmDialogData
  ) {}

  onConfirm(): void {
    this.dialogRef.close(true);
  }

  onDismiss(): void {
    this.dialogRef.close(false);
  }
}
