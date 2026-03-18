import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MaterialModule } from '../../../shared/material.module';
import { AuthService } from '../../../core/services/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MaterialModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  // 🌟 HTML'İN ARADIĞI SPINNER (YÜKLENİYOR) DURUMU EKLENDİ!
  isLoading = false;

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  onSubmit(): void {
    if (this.loginForm.valid) {
      
      this.isLoading = true; // ⏳ Butona basılınca dönme efektini başlat

      const loginData = {
        email: this.loginForm.value.email,
        password: this.loginForm.value.password
      };

      this.authService.login(loginData).subscribe({
        next: (res) => {
          this.snackBar.open('Giriş Başarılı! Yönlendiriliyorsunuz... 🚀', 'Kapat', { duration: 3000 });
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.isLoading = false; // ❌ Hata alırsak dönme efektini durdur
          const errorMsg = err.error?.message || 'Giriş Başarısız! Bilgilerinizi kontrol edin.';
          this.snackBar.open('❌ ' + errorMsg, 'Kapat', { duration: 3000 });
        }
      });
    }
  }
}