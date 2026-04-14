import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { MaterialModule } from '../../shared/material.module';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-settings-board',
  standalone: true,
  imports: [CommonModule, MaterialModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="settings-container">
      
      <!-- HEADER -->
      <div class="settings-header flex justify-between items-center mb-6">
        <div>
          <h1 class="page-title">Otomasyon ve Ayarlar</h1>
          <p class="page-subtitle">Sistemin genel özelliklerini, bildirim tercihlerinizi ve otomasyon kurallarını yapılandırın.</p>
        </div>
        <div class="header-actions">
          <button mat-stroked-button color="warn" (click)="resetSettings()" class="mr-3 p-button">
            <mat-icon>restart_alt</mat-icon>
            Varsayılana Dön
          </button>
          <button mat-flat-button color="primary" (click)="saveAllSettings()" class="p-button font-bold">
            <mat-icon>save</mat-icon>
            Tüm Değişiklikleri Kaydet
          </button>
        </div>
      </div>

      <div class="settings-card">
        <mat-tab-group animationDuration="0ms" class="custom-tab-group" [(selectedIndex)]="activeTab">
          
          <!-- TAB 1: PROFİL VE HESAP -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon class="tab-icon">person</mat-icon>
              <span>Profil ve Hesap</span>
            </ng-template>
            
            <div class="tab-content" [formGroup]="profileForm">
              <h3 class="section-title">Kişisel Bilgiler</h3>
              
              <div class="avatar-section">
                <div class="avatar-large">{{ avatarLetter }}</div>
                <div class="avatar-actions">
                  <input type="file" #fileInput accept="image/*" style="display: none;" (change)="onFileSelected($event)">
                  <button mat-stroked-button color="primary" type="button" (click)="fileInput.click()">Yeni Fotoğraf Yükle</button>
                  <button mat-button color="warn" type="button" (click)="removePhoto()">Kaldır</button>
                </div>
              </div>

              <div class="form-grid">
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Ad Soyad</mat-label>
                  <input matInput formControlName="fullName" placeholder="Örn: Halil Başpınar">
                </mat-form-field>
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Ünvan / Pozisyon</mat-label>
                  <input matInput formControlName="role" placeholder="Örn: Sistem Yöneticisi">
                </mat-form-field>
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>E-Posta Adresi</mat-label>
                  <input matInput formControlName="email">
                </mat-form-field>
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Telefon</mat-label>
                  <input matInput formControlName="phone">
                </mat-form-field>
              </div>

              <mat-divider class="my-4"></mat-divider>
              <h3 class="section-title">Şifre Değiştirme</h3>
              
              <div class="form-grid">
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Mevcut Şifre</mat-label>
                  <input matInput [type]="hidePassword ? 'password' : 'text'" formControlName="currentPass">
                  <button mat-icon-button matSuffix (click)="hidePassword = !hidePassword" type="button">
                    <mat-icon>{{hidePassword ? 'visibility_off' : 'visibility'}}</mat-icon>
                  </button>
                </mat-form-field>
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Yeni Şifre</mat-label>
                  <input matInput type="password" formControlName="newPass">
                </mat-form-field>
              </div>
              <button mat-stroked-button color="primary" type="button" (click)="updatePassword()" [disabled]="!profileForm.get('newPass')?.value">Şifreyi Güncelle</button>
            </div>
          </mat-tab>

          <!-- TAB 2: OTOMASYON KURALLARI -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon class="tab-icon">auto_awesome</mat-icon>
              <span>Otomasyon Yönetimi</span>
            </ng-template>

            <div class="tab-content" [formGroup]="authomationForm">
              <div class="flex justify-between items-center mb-4">
                <h3 class="section-title m-0">İş Akışı Otomasyonları</h3>
                <button mat-button color="primary" type="button" (click)="addNewAutomation()"><mat-icon>add</mat-icon> Yeni Kural Ekle</button>
              </div>
              
              <div class="control-list">
                <div class="control-list-item">
                  <div class="control-text">
                    <span class="c-title">Müşteri Karşılama (Hoş Geldiniz Tagi)</span>
                    <span class="c-desc">Yeni müşteri oluşturulduğunda belirlediğiniz otomatik Hoş Geldin e-postasını gönder.</span>
                  </div>
                  <mat-slide-toggle formControlName="welcomeEmail" color="primary"></mat-slide-toggle>
                </div>
                
                <div class="control-list-item">
                  <div class="control-text">
                    <span class="c-title">Fırsat Kazanıldığında Fatura Taslağı Oluştur</span>
                    <span class="c-desc">CRM panosunda "Kazanıldı" aşamasına çekilen fırsatlar için arka planda hızlı fatura taslağı hazırla.</span>
                  </div>
                  <mat-slide-toggle formControlName="autoInvoice" color="primary"></mat-slide-toggle>
                </div>

                <div class="control-list-item">
                  <div class="control-text">
                    <span class="c-title">Hareketsiz Fırsatları Bildir</span>
                    <span class="c-desc">7 günden fazla işlem yapılmayan fırsatları yöneticiye otomatik bildir.</span>
                  </div>
                  <mat-slide-toggle formControlName="inactiveDeals" color="primary"></mat-slide-toggle>
                </div>

                <div class="control-list-item">
                  <div class="control-text">
                    <span class="c-title">Destek Talebi (SLA) Uyarı Cihazı</span>
                    <span class="c-desc">Çözüm süresini geçmeye yaklaşan veya geçen destek biletleri için alarm çal.</span>
                  </div>
                  <mat-slide-toggle formControlName="slaAlerts" color="primary"></mat-slide-toggle>
                </div>

                <!-- Dinamik Eklenen Kurallar -->
                <div class="control-list-item" *ngFor="let rule of customRules; let i = index">
                  <div class="control-text">
                    <span class="c-title">{{ rule.title }}</span>
                    <span class="c-desc">{{ rule.desc }}</span>
                  </div>
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <mat-slide-toggle [(ngModel)]="rule.enabled" [ngModelOptions]="{standalone: true}" color="primary"></mat-slide-toggle>
                    <button mat-icon-button color="warn" (click)="removeCustomRule(i)" matTooltip="Kuralı Sil" style="width: 32px; height: 32px;">
                      <mat-icon style="font-size: 18px; width: 18px; height: 18px;">close</mat-icon>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </mat-tab>

          <!-- TAB 3: BİLDİRİM TERCİHLERİ -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon class="tab-icon">notifications</mat-icon>
              <span>Bildirim Tercihleri</span>
            </ng-template>

            <div class="tab-content" [formGroup]="notificationForm">
              <h3 class="section-title">E-posta Bildirimleri</h3>
              <div class="control-list mb-6">
                <div class="control-list-item">
                  <mat-checkbox formControlName="emailMarketing" color="primary">Pazarlama ve Bültenler</mat-checkbox>
                </div>
                <div class="control-list-item">
                  <mat-checkbox formControlName="emailMentions" color="primary">Biri beni görevde veya notta etiketlediğinde</mat-checkbox>
                </div>
                <div class="control-list-item">
                  <mat-checkbox formControlName="emailWeekly" color="primary">Haftalık CRM özet raporları</mat-checkbox>
                </div>
              </div>

              <h3 class="section-title">Push (Uygulama İçi) Bildirimler</h3>
              <div class="control-list">
                <div class="control-list-item">
                  <mat-slide-toggle formControlName="pushNewCase" color="primary">Yeni Destek Talebi Geldiğinde</mat-slide-toggle>
                </div>
                <div class="control-list-item">
                  <mat-slide-toggle formControlName="pushDealWon" color="primary">Ekipte Biri Fırsat Kazandığında</mat-slide-toggle>
                </div>
                <div class="control-list-item">
                  <mat-slide-toggle formControlName="pushReminders" color="primary">Görev Hatırlatıcıları</mat-slide-toggle>
                </div>
              </div>
            </div>
          </mat-tab>

          <!-- TAB 4: SİSTEM -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon class="tab-icon">settings_suggest</mat-icon>
              <span>Sistem ve Görünüm</span>
            </ng-template>

            <div class="tab-content" [formGroup]="systemForm">
              <h3 class="section-title">Arayüz Tercihleri</h3>
              
              <div class="form-grid">
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Sistem Dili</mat-label>
                  <mat-select formControlName="language">
                    <mat-option value="tr">Türkçe</mat-option>
                    <mat-option value="en">English (US)</mat-option>
                    <mat-option value="de">Deutsch</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Saat Dilimi</mat-label>
                  <mat-select formControlName="timezone">
                    <mat-option value="EAT">Europe/Istanbul (UTC+03:00)</mat-option>
                    <mat-option value="CET">Central Europe (UTC+01:00)</mat-option>
                    <mat-option value="GMT">London (GMT)</mat-option>
                  </mat-select>
                </mat-form-field>
              </div>

              <h3 class="section-title mt-4">Güvenlik ve İzinler</h3>
              <div class="control-list">
                <div class="control-list-item">
                  <div class="control-text">
                    <span class="c-title">İki Aşamalı Doğrulama (2FA)</span>
                    <span class="c-desc">Girişlerde mobil onay kodu veya Authenticator talep eder.</span>
                  </div>
                  <button mat-stroked-button color="primary" type="button" (click)="toggle2fa()">
                    {{ systemForm.value.twoFactorEnabled ? 'Devre Dışı Bırak' : 'Hemen Kur' }}
                  </button>
                </div>
              </div>
              
              <div class="danger-zone mt-6">
                <h3 class="section-title text-red" style="color: #ef4444;">Tehlikeli İşlemler</h3>
                <p class="text-xs text-gray-500 mb-3">Hesabınızı silerseniz bağlı tüm veriler anında yok edilir. Bu işlem geri alınamaz.</p>
                <button mat-flat-button color="warn" type="button" (click)="deleteAccount()">Sistemi Kalıcı Olarak Sil</button>
              </div>
            </div>
          </mat-tab>

        </mat-tab-group>
      </div>
      
    </div>
  `,
  styles: [`
    .settings-container {
      padding: 24px 32px;
      height: calc(100vh - 64px);
      overflow-y: auto;
      overflow-x: hidden;
      background-color: transparent;
      font-family: 'Inter', 'Roboto', sans-serif;
    }
    
    .settings-container::-webkit-scrollbar { width: 6px; }
    .settings-container::-webkit-scrollbar-track { background: transparent; }
    .settings-container::-webkit-scrollbar-thumb { background-color: rgba(148, 163, 184, 0.3); border-radius: 10px; }
    
    .flex { display: flex; }
    .justify-between { justify-content: space-between; }
    .items-center { align-items: center; }
    .mb-6 { margin-bottom: 24px; }
    .mb-4 { margin-bottom: 16px; }
    .mb-3 { margin-bottom: 12px; }
    .mt-4 { margin-top: 16px; }
    .mt-6 { margin-top: 24px; }
    .mr-3 { margin-right: 12px; }
    .w-full { width: 100%; }
    .p-button { height: 40px; border-radius: 8px; }
    .font-bold { font-weight: 600; }
    .m-0 { margin: 0; }
    
    .page-title { font-size: 1.5rem; font-weight: 700; color: #1e293b; margin: 0 0 4px 0; }
    .page-subtitle { font-size: 0.85rem; color: #64748b; margin: 0; }
    .header-actions { display: flex; align-items: center; }

    .settings-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
      overflow: hidden;
      min-height: 500px;
    }

    ::ng-deep .custom-tab-group .mat-mdc-tab-header {
      border-bottom: 1px solid #e2e8f0;
      background-color: #f8fafc;
    }
    ::ng-deep .custom-tab-group .mat-mdc-tab { height: 56px; }
    ::ng-deep .custom-tab-group .mdc-tab__text-label { font-size: 0.9rem; font-weight: 500; font-family: 'Inter', sans-serif; color: #475569; display: flex; align-items: center; gap: 8px; }
    ::ng-deep .custom-tab-group .mdc-tab--active .mdc-tab__text-label { color: #2563eb; font-weight: 600; }
    ::ng-deep .custom-tab-group .mdc-tab-indicator__content--underline { border-color: #2563eb !important; border-top-width: 3px !important; }

    .tab-icon { margin-right: 4px; font-size: 20px; width: 20px; height: 20px; }

    .tab-content { padding: 32px; max-width: 800px; }
    .section-title { font-size: 1.05rem; font-weight: 600; color: #1e293b; margin: 0 0 20px 0; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; }
    
    /* AVATAR */
    .avatar-section { display: flex; align-items: center; gap: 24px; margin-bottom: 24px; }
    .avatar-large { width: 80px; height: 80px; border-radius: 50%; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 28px; box-shadow: 0 4px 10px rgba(59, 130, 246, 0.3); }
    .avatar-actions { display: flex; gap: 12px; }

    /* FORMS */
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 20px; }
    ::ng-deep .form-grid .mat-mdc-text-field-wrapper { background-color: transparent !important; }
    ::ng-deep .form-grid .mdc-text-field--outlined:not(.mdc-text-field--disabled) .mdc-notched-outline__leading,
    ::ng-deep .form-grid .mdc-text-field--outlined:not(.mdc-text-field--disabled) .mdc-notched-outline__notch,
    ::ng-deep .form-grid .mdc-text-field--outlined:not(.mdc-text-field--disabled) .mdc-notched-outline__trailing { border-color: #cbd5e1; }
    
    /* CONTROLS */
    .control-list { display: flex; flex-direction: column; }
    .control-list-item { 
      display: flex; 
      justify-content: space-between; 
      align-items: center; 
      padding: 16px; 
      border: 1px solid #f1f5f9; 
      border-radius: 8px; 
      margin-bottom: 12px;
      transition: background-color 0.2s;
    }
    .control-list-item:hover { background-color: #f8fafc; }
    .control-text { display: flex; flex-direction: column; gap: 4px; max-width: 80%; }
    .c-title { font-weight: 600; font-size: 0.9rem; color: #1e293b; }
    .c-desc { font-size: 0.8rem; color: #64748b; }
    
    .danger-zone { padding: 20px; border: 1px dashed #fca5a5; background-color: #fef2f2; border-radius: 8px; }
  `]
})
export class SettingsBoardComponent implements OnInit {
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);

  activeTab = 0;
  hidePassword = true;
  avatarLetter = 'H';
  selectedPhotoName = '';

  customRules: { title: string; desc: string; enabled: boolean }[] = [];

  profileForm!: FormGroup;
  authomationForm!: FormGroup;
  notificationForm!: FormGroup;
  systemForm!: FormGroup;

  ngOnInit() {
    this.initForms();
  }

  initForms() {
    this.profileForm = this.fb.group({
      fullName: ['Halil Başpınar', Validators.required],
      role: ['Sistem Yöneticisi'],
      email: ['halil@pulsea.com', [Validators.required, Validators.email]],
      phone: ['+90 532 000 00 00'],
      currentPass: [''],
      newPass: ['']
    });

    this.authomationForm = this.fb.group({
      welcomeEmail: [true],
      autoInvoice: [false],
      inactiveDeals: [true],
      slaAlerts: [true]
    });

    this.notificationForm = this.fb.group({
      emailMarketing: [false],
      emailMentions: [true],
      emailWeekly: [true],
      pushNewCase: [true],
      pushDealWon: [true],
      pushReminders: [false]
    });

    this.systemForm = this.fb.group({
      language: ['tr'],
      timezone: ['EAT'],
      twoFactorEnabled: [false]
    });
  }

  // --- ACTIONS ---

  onFileSelected(event: any) {
    const file = event.target?.files?.[0];
    if (file) {
      this.selectedPhotoName = file.name;
      this.avatarLetter = file.name.charAt(0).toUpperCase();
      this.snackBar.open(`Fotoğraf yüklendi: ${file.name}`, 'Kapat', { duration: 3000 });
    }
  }

  removePhoto() {
    this.avatarLetter = this.profileForm.get('fullName')?.value?.charAt(0) || 'H';
    this.selectedPhotoName = '';
    this.snackBar.open('Profil fotoğrafı başarıyla kaldırıldı.', 'Kapat', { duration: 2000 });
  }

  updatePassword() {
    let newP = this.profileForm.get('newPass')?.value;
    if(!newP) return;
    this.snackBar.open('Şifreniz güvenli bir şekilde güncellendi.', 'Kapat', { duration: 3000 });
    this.profileForm.patchValue({ currentPass: '', newPass: '' });
  }

  addNewAutomation() {
    const ruleNum = this.customRules.length + 1;
    this.customRules.push({
      title: `Özel Kural #${ruleNum}`,
      desc: 'Kullanıcı tanımlı otomasyon kuralı.',
      enabled: true
    });
    this.snackBar.open('Yeni otomasyon kuralı eklendi. Başlığını düzenleyebilirsiniz.', 'Kapat', { duration: 3000 });
  }

  removeCustomRule(index: number) {
    this.customRules.splice(index, 1);
    this.snackBar.open('Kural kaldırıldı.', 'Kapat', { duration: 2000 });
  }

  toggle2fa() {
    const isEnabled = this.systemForm.get('twoFactorEnabled')?.value;
    this.systemForm.patchValue({ twoFactorEnabled: !isEnabled });
    const msg = !isEnabled ? 'İki aşamalı doğrulama aktifleştirildi.' : 'İki aşamalı doğrulama kapatıldı.';
    this.snackBar.open(msg, 'Kapat', { duration: 3000 });
  }

  deleteAccount() {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Hesabı Sil',
        message: 'Tüm sistemi sıfırlamak ve hesabı silmek istediğinize emin misiniz? Bu işlem geri alınamaz!',
        confirmTitle: 'Evet, Sil',
        cancelTitle: 'Vazgeç'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if(result) {
        this.snackBar.open('API talebi reddedildi! Güvenlik kilidi devrede.', 'Tamam', { duration: 4000 });
      }
    });
  }

  resetSettings() {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Ayarları Sıfırla',
        message: 'Kişisel ayarlarınız sıfırlansın mı?',
        confirmTitle: 'Sıfırla',
        cancelTitle: 'Vazgeç'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if(result) {
        this.initForms();
        this.snackBar.open('Ayarlar fabrika ayarlarına döndürüldü.', 'Kapat', { duration: 2000 });
      }
    });
  }

  saveAllSettings() {
    // Check main validities
    if(this.profileForm.invalid) {
      this.snackBar.open('Lütfen profil bilgilerindeki hatalı alanları düzeltin.', 'Kapat', { duration: 3000 });
      this.activeTab = 0; // go to profile tab
      return;
    }

    // Simulate backend patch
    setTimeout(() => {
      this.snackBar.open('Tüm değişiklikler başarıyla buluta kaydedildi!', 'Kapat', { 
        duration: 4000, 
        panelClass: ['bg-green-500', 'text-white'] 
      });
    }, 400); // 400ms simulate delay
  }

}
