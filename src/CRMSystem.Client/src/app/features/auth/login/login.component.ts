import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/services/auth.service';
import { MaterialModule } from '../../../shared/material.module';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MaterialModule], // Material modülümüzü import ettik 🧩
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  isLoading = false;
  returnUrl: string = '/dashboard';

  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private snackBar = inject(MatSnackBar);

  ngOnInit(): void {
    // Form kurallarını (Validation) belirliyoruz
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      passwordHash: ['', [Validators.required, Validators.minLength(6)]]
    });

    // Guard'dan gelen bir returnUrl varsa onu yakala, yoksa dashboard'a git
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';
  }

  onSubmit(): void {
    if (this.loginForm.invalid) return;

    this.isLoading = true;
    
    // Auth servisi üzerinden Backend'e giriş isteği atıyoruz 🚀
    this.authService.login(this.loginForm.value).subscribe({
      next: () => {
        this.snackBar.open('Giriş başarılı! Yönlendiriliyorsunuz...', 'Kapat', { duration: 3000 });
        this.router.navigateByUrl(this.returnUrl);
      },
      error: (err) => {
        this.isLoading = false;
        this.snackBar.open('Giriş başarısız. Lütfen bilgilerinizi kontrol edin.', 'Kapat', { duration: 3000 });
        console.error('Login Hatası:', err);
      }
    });
  }
}