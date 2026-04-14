import { Component, inject, ChangeDetectorRef, AfterViewInit } from '@angular/core'; // 🌟 Eklendi
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MaterialModule } from '../../shared/material.module';
import { AuthService } from '../../core/services/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MaterialModule],
  template: `
    <div class="login-container">
      <mat-card class="login-card">
        <div class="login-header">
          <mat-icon class="logo-icon">rocket_launch</mat-icon>
          <h1 class="brand-name">Pulsea CRM</h1>
          <p class="subtitle">Hoş geldiniz, lütfen giriş yapın.</p>
        </div>

        <form [formGroup]="loginForm" (ngSubmit)="onLogin()" class="login-form">
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>E-posta</mat-label>
            <input matInput type="email" formControlName="email" placeholder="admin@pulsea.com">
            <mat-icon matPrefix>mail</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Şifre</mat-label>
            <input matInput [type]="hidePassword ? 'password' : 'text'" formControlName="password">
            <mat-icon matPrefix>lock</mat-icon>
            <button mat-icon-button matSuffix (click)="hidePassword = !hidePassword" type="button">
              <mat-icon>{{ hidePassword ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </mat-form-field>

          <button mat-flat-button color="primary" class="login-btn" [disabled]="loginForm.invalid || isLoading">
            {{ isLoading ? 'Giriş Yapılıyor...' : 'Giriş Yap' }}
          </button>
        </form>
      </mat-card>
    </div>
  `,
  styles: [`
    .login-container { height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #1e1e2f 0%, #3b82f6 100%); }
    .login-card { width: 100%; max-width: 400px; padding: 40px; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.2) !important; }
    .login-header { text-align: center; margin-bottom: 32px; }
    .logo-icon { font-size: 48px; height: 48px; width: 48px; color: #3b82f6; margin-bottom: 12px; }
    .brand-name { font-size: 1.8rem; font-weight: 800; color: #1e293b; margin: 0; }
    .subtitle { color: #64748b; font-size: 0.9rem; margin-top: 8px; }
    .login-form { display: flex; flex-direction: column; gap: 8px; }
    .full-width { width: 100%; }
    .login-btn { margin-top: 16px; padding: 24px; font-size: 1rem; font-weight: 600; border-radius: 8px; }
  `]
})
export class LoginComponent implements AfterViewInit { // 🌟 implements eklendi
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef); // 🌟 Hata Engelleyici Sigorta!

  hidePassword = true;
  isLoading = false;

  loginForm: FormGroup = this.fb.group({
    email: ['admin@pulsea.com', [Validators.required, Validators.email]],
    password: ['123456', Validators.required]
  });

  // 🌟 NG0100 HATASINI SUSTURAN METOT
  ngAfterViewInit() {
    this.cdr.detectChanges();
  }

  onLogin() {
    if (this.loginForm.valid) {
      this.isLoading = true;
      this.authService.login(this.loginForm.value).subscribe({
        next: () => {
          this.snackBar.open('✅ Başarıyla giriş yapıldı.', 'Kapat', { duration: 2000 });
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.isLoading = false;
          // 🚨 Tarayıcı konsoluna hatanın asıl sebebini (CORS vb.) yazdırıyoruz:
          console.error("🚨 GİRİŞ HATASI DETAYI:", err); 
          this.snackBar.open('❌ Giriş başarısız oldu.', 'Kapat', { duration: 3000 });
        }
      });
    }
  }
}