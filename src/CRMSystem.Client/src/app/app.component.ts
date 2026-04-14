import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { MaterialModule } from './shared/material.module';
import { AuthService } from './core/services/auth.service';
import { SignalRService, SignalRNotification } from './core/services/signalr.service';
import { NotificationService, NotificationItem } from './core/services/notification.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { SearchService, SearchResult } from './core/services/search.service';
// 🚨 ThemeService importu silindi!

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule, MaterialModule, ReactiveFormsModule],
  template: `
    <div *ngIf="isLoginPage()" class="login-wrapper">
      <router-outlet></router-outlet>
    </div>

    <mat-sidenav-container *ngIf="!isLoginPage()" class="sidenav-container">
      
      <mat-sidenav mode="side" opened class="custom-sidebar">
        <div class="sidebar-header">
          <mat-icon class="logo-icon">rocket_launch</mat-icon>
          <h1 class="brand-name">Pulsea</h1>
        </div>

        <div class="search-container">
          <mat-form-field appearance="outline" class="search-field">
            <mat-icon matPrefix class="search-icon">search</mat-icon>
            <input matInput type="text" placeholder="Müşteri veya fırsat ara..." [formControl]="searchControl" [matAutocomplete]="auto">
            <mat-autocomplete #auto="matAutocomplete" (optionSelected)="onSearchResultSelected($event)">
              <mat-option *ngFor="let result of searchResults" [value]="result" class="search-option">
                <div class="search-result-item">
                  <mat-icon class="result-icon">{{ result.type === 'Customer' ? 'person' : 'handshake' }}</mat-icon>
                  <div class="result-text">
                    <span class="result-title">{{ result.title }}</span>
                    <span class="result-subtitle">{{ result.subtitle }}</span>
                  </div>
                </div>
              </mat-option>
            </mat-autocomplete>
          </mat-form-field>
        </div>

        <mat-nav-list class="nav-menu scrollable-menu" style="display: flex; flex-direction: column; height: calc(100vh - 165px);">
          <div style="flex: 1;">
            <a mat-list-item routerLink="/dashboard" routerLinkActive="active-link" class="menu-item">
              <mat-icon matListItemIcon>dashboard</mat-icon>
              <span matListItemTitle>Ana Panel</span>
            </a>
            <a mat-list-item routerLink="/customers" routerLinkActive="active-link" class="menu-item">
              <mat-icon matListItemIcon>people</mat-icon>
              <span matListItemTitle>Müşteriler</span>
            </a>
            <a mat-list-item routerLink="/deals" routerLinkActive="active-link" class="menu-item">
              <mat-icon matListItemIcon>handshake</mat-icon>
              <span matListItemTitle>Fırsatlar</span>
            </a>
            <a mat-list-item routerLink="/tasks" routerLinkActive="active-link" class="menu-item">
              <mat-icon matListItemIcon>task</mat-icon>
              <span matListItemTitle>Görevler ve Aktiviteler</span>
            </a>
            <a mat-list-item routerLink="/marketing" routerLinkActive="active-link" class="menu-item">
              <mat-icon matListItemIcon>campaign</mat-icon>
              <span matListItemTitle>Kampanya ve Otomasyon</span>
            </a>
            <a mat-list-item routerLink="/cases" routerLinkActive="active-link" class="menu-item">
              <mat-icon matListItemIcon>support_agent</mat-icon>
              <span matListItemTitle>Destek Talepleri</span>
            </a>
            <a mat-list-item routerLink="/reports" routerLinkActive="active-link" class="menu-item">
              <mat-icon matListItemIcon>analytics</mat-icon>
              <span matListItemTitle>Raporlar ve Analiz</span>
            </a>
            <a mat-list-item routerLink="/settings" routerLinkActive="active-link" class="menu-item">
              <mat-icon matListItemIcon>settings</mat-icon>
              <span matListItemTitle>Otomasyon ve Ayarlar</span>
            </a>
          </div>
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content class="main-content" (click)="closeNotificationPanel()">
        
        <div class="top-bar">
          <div class="spacer"></div> 
          <div class="top-actions">
            
            <div class="notification-wrapper" (click)="$event.stopPropagation()">
              <button mat-icon-button class="notification-bell" (click)="toggleNotificationPanel()" matTooltip="Bildirimler">
                <mat-icon [matBadge]="unreadCount > 0 ? unreadCount : null" matBadgeColor="warn" matBadgeSize="small" [matBadgeHidden]="unreadCount === 0">
                  notifications
                </mat-icon>
              </button>

              <div class="notification-panel" *ngIf="showNotificationPanel">
                <div class="notification-panel-header">
                  <span class="notification-panel-title">Bildirimler</span>
                  <button mat-button class="mark-read-btn" (click)="markAllAsRead()" *ngIf="unreadCount > 0">Tümünü Okundu Yap</button>
                </div>
                <div class="notification-list" *ngIf="notifications.length > 0; else emptyNotif">
                  <div class="notification-item" *ngFor="let notif of notifications" [class.unread]="!notif.isRead" (click)="onNotificationClick(notif)">
                    <mat-icon class="notif-icon" [style.color]="getNotifIconColor(notif.title)">{{ getNotifIcon(notif.title) }}</mat-icon>
                    <div class="notif-content">
                      <span class="notif-title">{{ notif.title }}</span>
                      <span class="notif-message">{{ notif.message }}</span>
                      <span class="notif-time">{{ formatNotifTime(notif.createdDate) }}</span>
                    </div>
                    <div class="unread-dot" *ngIf="!notif.isRead"></div>
                  </div>
                </div>
                <ng-template #emptyNotif>
                  <div class="empty-notif">
                    <mat-icon style="opacity: 0.3; font-size: 28px; height: 28px; width: 28px;">notifications_off</mat-icon>
                    <span>Henüz bildirim yok</span>
                  </div>
                </ng-template>
              </div>
            </div>

            <button mat-icon-button class="profile-btn" [matMenuTriggerFor]="profileMenu" matTooltip="Hesabım">
              <div class="avatar">H</div>
            </button>

            <mat-menu #profileMenu="matMenu" class="custom-profile-menu" xPosition="before">
              <div class="menu-header-box">
                <div class="avatar-large">H</div>
                <div class="user-info">
                  <span class="user-name">Halil</span>
                  <span class="user-role">Sistem Yöneticisi</span>
                </div>
              </div>
              <mat-divider></mat-divider>
              <button mat-menu-item (click)="openProfile()">
                <mat-icon>person</mat-icon>
                <span>Profilim</span>
              </button>
              <mat-divider></mat-divider>
              <button mat-menu-item (click)="logout()" class="logout-menu-item">
                <mat-icon style="color: #ef4444;">logout</mat-icon>
                <span style="color: #ef4444;">Çıkış Yap</span>
              </button>
            </mat-menu>

          </div>
        </div>

        <div class="page-container">
          <router-outlet></router-outlet>
        </div>

      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    .sidenav-container { height: 100vh; background-color: var(--mat-sys-surface); transition: background-color 0.3s; }
    .custom-sidebar { width: 260px; background-color: #1e1e2f; border-right: none; box-shadow: 4px 0 10px rgba(0,0,0,0.05); overflow: visible !important; }
    .sidebar-header { display: flex; align-items: center; padding: 24px 20px 24px 20px; position: relative; gap: 4px; }
    .logo-icon { color: #60a5fa; margin-right: 8px; font-size: 28px; height: 28px; width: 28px; }
    .brand-name { color: #ffffff; font-size: 1.5rem; font-weight: 700; margin: 0; letter-spacing: 0.5px; }
    .spacer { flex: 1 1 auto; }
    .nav-menu { padding: 0 12px; }
    .scrollable-menu { overflow-y: auto; overflow-x: hidden; }
    .scrollable-menu::-webkit-scrollbar { width: 5px; }
    .scrollable-menu::-webkit-scrollbar-track { background: transparent; }
    .scrollable-menu::-webkit-scrollbar-thumb { background-color: rgba(148, 163, 184, 0.3); border-radius: 10px; }
    .scrollable-menu::-webkit-scrollbar-thumb:hover { background-color: rgba(148, 163, 184, 0.5); }
    ::ng-deep .menu-item { border-radius: 8px !important; margin-bottom: 6px !important; transition: all 0.2s ease !important; }
    ::ng-deep .menu-item .mdc-list-item__primary-text,
    ::ng-deep .menu-item span.mat-mdc-list-item-title { color: #e2e8f0 !important; font-weight: 500; font-size: 0.95rem; }
    ::ng-deep .menu-item mat-icon { color: #94a3b8 !important; margin-right: 8px !important; }
    ::ng-deep .active-link { background-color: rgba(59, 130, 246, 0.20) !important; border-left: 4px solid #3b82f6 !important; }
    ::ng-deep .active-link .mdc-list-item__primary-text,
    ::ng-deep .active-link span.mat-mdc-list-item-title { color: #ffffff !important; font-weight: 600 !important; }
    ::ng-deep .active-link mat-icon { color: #60a5fa !important; }
    
    .main-content { background-color: transparent; overflow-y: auto; overflow-x: hidden; }
    .login-wrapper { height: 100vh; width: 100%; }

    .top-bar { 
      display: flex; 
      align-items: center; 
      padding: 16px 32px; 
      position: sticky; 
      top: 0; 
      z-index: 99; 
      background-color: var(--mat-sys-surface); 
      transition: background-color 0.3s;
    }
    .top-actions { display: flex; align-items: center; gap: 16px; }
    .notification-wrapper { position: relative; }
    .page-container { padding: 0 32px 32px 32px; }

    .profile-btn { margin-left: 0; width: 40px !important; height: 40px !important; padding: 0 !important; }
    .avatar { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 15px; border: 2px solid #e2e8f0; transition: border-color 0.2s; }
    .profile-btn:hover .avatar { border-color: #3b82f6; }
    
    .menu-header-box { padding: 16px; display: flex; align-items: center; gap: 12px; outline: none; }
    .avatar-large { width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px; }
    .user-info { display: flex; flex-direction: column; }
    .user-name { font-weight: 700; font-size: 0.9rem; color: #1e293b; line-height: 1.2; }
    .user-role { font-size: 0.75rem; color: #64748b; margin-top: 2px; }
    ::ng-deep .logout-menu-item:hover { background-color: rgba(239, 68, 68, 0.05) !important; }

    .notification-bell { color: #94a3b8; transition: color 0.2s; }
    .notification-bell:hover { color: #60a5fa; }
    ::ng-deep .notification-bell .mat-badge-content { font-size: 9px; font-weight: 700; }
    
    .notification-panel { 
      position: absolute; 
      top: 50px; 
      right: -10px; 
      width: 340px; 
      background: #ffffff; 
      border-radius: 12px; 
      box-shadow: 0 10px 25px rgba(0,0,0,0.15), 0 4px 6px rgba(0,0,0,0.05); 
      z-index: 1000; 
      max-height: 360px; 
      overflow: hidden; 
      display: flex; 
      flex-direction: column; 
      animation: slideDown 0.2s ease; 
      transform-origin: top right;
    }
    @keyframes slideDown { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
    
    .notification-panel-header { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; border-bottom: 1px solid #f1f5f9; }
    .notification-panel-title { font-size: 0.85rem; font-weight: 700; color: #1e293b; }
    .mark-read-btn { font-size: 0.7rem; color: #3b82f6; font-weight: 600; padding: 0 8px; min-height: 28px; line-height: 28px; }
    .notification-list { overflow-y: auto; max-height: 280px; }
    .notification-item { display: flex; align-items: flex-start; gap: 10px; padding: 12px 16px; cursor: pointer; transition: background-color 0.15s; border-bottom: 1px solid #f8fafc; position: relative; }
    .notification-item:hover { background-color: #f8fafc; }
    .notification-item.unread { background-color: #eff6ff; }
    .notif-icon { font-size: 20px; height: 20px; width: 20px; margin-top: 2px; flex-shrink: 0; }
    .notif-content { display: flex; flex-direction: column; flex: 1; min-width: 0; }
    .notif-title { font-size: 0.78rem; font-weight: 600; color: #1e293b; }
    .notif-message { font-size: 0.72rem; color: #64748b; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .notif-time { font-size: 0.65rem; color: #94a3b8; margin-top: 4px; }
    .unread-dot { width: 8px; height: 8px; background: #3b82f6; border-radius: 50%; flex-shrink: 0; margin-top: 6px; }
    .empty-notif { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 32px 16px; color: #94a3b8; font-size: 0.8rem; }

    .search-container { padding: 0 16px 16px 16px; }
    .search-field { width: 100%; }
    ::ng-deep .search-field .mdc-text-field--outlined { border-radius: 8px !important; background-color: #0f172a !important; }
    ::ng-deep .search-field .mdc-notched-outline__leading, ::ng-deep .search-field .mdc-notched-outline__notch, ::ng-deep .search-field .mdc-notched-outline__trailing { border-color: transparent !important; }
    ::ng-deep .search-field .mat-mdc-form-field-input-control { color: #e2e8f0 !important; font-size: 0.85rem !important; }
    ::ng-deep .search-field .mat-mdc-form-field-input-control::placeholder { color: #64748b !important; }
    .search-icon { color: #64748b !important; margin-right: 8px; font-size: 20px; width: 20px; height: 20px; }
    .search-result-item { display: flex; align-items: center; padding: 8px 0; }
    .result-icon { color: #94a3b8; margin-right: 12px; }
    .result-text { display: flex; flex-direction: column; line-height: 1.2; }
    .result-title { font-weight: 600; font-size: 0.85rem; color: #1e293b; }
    .result-subtitle { font-size: 0.75rem; color: #64748b; margin-top: 2px; }
    ::ng-deep .mat-mdc-option { border-bottom: 1px solid #f1f5f9; }
    ::ng-deep .mat-mdc-option:last-child { border-bottom: none; }
  `]
})
export class AppComponent implements OnInit, OnDestroy {
  router = inject(Router);
  authService = inject(AuthService);
  signalRService = inject(SignalRService);
  notificationService = inject(NotificationService);
  snackBar = inject(MatSnackBar);
  searchService = inject(SearchService);
  // 🚨 ThemeService injecti silindi!

  unreadCount = 0;
  showNotificationPanel = false;
  notifications: NotificationItem[] = [];

  searchControl = new FormControl('');
  searchResults: SearchResult[] = [];

  private searchSub!: Subscription;
  private signalRSub!: Subscription;
  private unreadSub!: Subscription;
  // 🚨 themeSub silindi!

  isLoginPage(): boolean {
    return this.router.url.includes('/login') || this.router.url === '/';
  }

  ngOnInit(): void {
    if (!this.isLoginPage() && this.authService.getToken()) {
      this.initSignalR();
    }

    this.router.events.subscribe(() => {
      if (!this.isLoginPage() && this.authService.getToken() && !this.signalRSub) {
        this.initSignalR();
      }
    });

    this.searchSub = this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(query => this.searchService.search(query || ''))
    ).subscribe(results => {
      this.searchResults = results;
    });

    // 🚨 Tema dinleyicisi silindi!
  }

  openProfile() {
    this.router.navigate(['/settings']);
  }

  onSearchResultSelected(event: any): void {
    const selected: SearchResult = event.option.value;
    if (selected.type === 'Customer') {
      this.router.navigate(['/customers']);
      this.snackBar.open(`🔍 Müşteri seçildi: ${selected.title}`, 'Kapat', { duration: 2000 });
    } else if (selected.type === 'Deal') {
      this.router.navigate(['/deals']);
      this.snackBar.open(`🔍 Fırsat seçildi: ${selected.title}`, 'Kapat', { duration: 2000 });
    }
    this.searchControl.setValue('');
  }

  private initSignalR(): void {
    this.signalRService.startConnection();
    this.signalRSub = this.signalRService.notification$.subscribe((notif: SignalRNotification) => {
      this.snackBar.open(`🔔 ${notif.message}`, 'Tamam', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top' });
      this.loadNotifications();
    });
    this.unreadSub = this.signalRService.unreadCount$.subscribe(count => { this.unreadCount = count; });
    this.loadUnreadCount();
    this.loadNotifications();
  }

  private loadUnreadCount(): void {
    this.notificationService.getUnreadCount().subscribe({
      next: (data) => { this.unreadCount = data.count; this.signalRService.setUnreadCount(data.count); },
      error: () => { }
    });
  }

  private loadNotifications(): void {
    this.notificationService.getAll().subscribe({
      next: (data) => this.notifications = data.slice(0, 10),
      error: () => { }
    });
  }

  toggleNotificationPanel(): void {
    this.showNotificationPanel = !this.showNotificationPanel;
    if (this.showNotificationPanel) { this.loadNotifications(); }
  }

  closeNotificationPanel(): void {
    this.showNotificationPanel = false;
  }

  onNotificationClick(notif: NotificationItem): void {
    if (!notif.isRead) {
      this.notificationService.markAsRead(notif.id).subscribe(() => { notif.isRead = true; this.loadUnreadCount(); });
    }
    this.showNotificationPanel = false;

    // Bildirime göre ilgili sayfaya yönlendir
    const msg = (notif.title + ' ' + notif.message).toLowerCase();
    if (msg.includes('müşteri') || msg.includes('kişi')) {
      this.router.navigate(['/customers']);
    } else if (msg.includes('fırsat') || msg.includes('deal') || msg.includes('aşama')) {
      this.router.navigate(['/deals']);
    } else if (msg.includes('görev') || msg.includes('task')) {
      this.router.navigate(['/tasks']);
    } else if (msg.includes('kampanya') || msg.includes('marketing')) {
      this.router.navigate(['/marketing']);
    } else if (msg.includes('talep') || msg.includes('destek') || msg.includes('case')) {
      this.router.navigate(['/cases']);
    } else {
      this.snackBar.open(`📋 ${notif.message}`, 'Kapat', { duration: 4000 });
    }
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead().subscribe(() => {
      this.notifications.forEach(n => n.isRead = true);
      this.unreadCount = 0;
      this.signalRService.resetUnreadCount();
    });
  }

  getNotifIcon(title: string): string {
    if (title.includes('Yeni')) return 'person_add';
    if (title.includes('Güncellendi')) return 'edit';
    if (title.includes('Silindi')) return 'delete';
    return 'notifications';
  }

  getNotifIconColor(title: string): string {
    if (title.includes('Yeni')) return '#10b981';
    if (title.includes('Güncellendi')) return '#3b82f6';
    if (title.includes('Silindi')) return '#ef4444';
    return '#94a3b8';
  }

  formatNotifTime(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dk önce`;
    if (diffHours < 24) return `${diffHours} saat önce`;
    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  logout() {
    this.signalRService.stopConnection();
    this.authService.logout();
    this.showNotificationPanel = false;
    this.router.navigate(['/login']);
  }

  ngOnDestroy(): void {
    this.signalRSub?.unsubscribe();
    this.unreadSub?.unsubscribe();
    this.searchSub?.unsubscribe();
    // 🚨 themeSub silindi!
    this.signalRService.stopConnection();
  }
}