import { Injectable, inject } from '@angular/core';
import { Subject } from 'rxjs';
import * as signalR from '@microsoft/signalr';
import { AuthService } from './auth.service';

export interface SignalRNotification {
  title: string;
  message: string;
  time: string;
}

@Injectable({
  providedIn: 'root'
})
export class SignalRService {
  private hubConnection!: signalR.HubConnection;
  private authService = inject(AuthService);

  // 🔔 Diğer componentlerin abone olabileceği bildirim akışı
  private notificationSubject = new Subject<SignalRNotification>();
  public notification$ = this.notificationSubject.asObservable();

  // 🔢 Okunmamış bildirim sayacı
  private unreadCountSubject = new Subject<number>();
  public unreadCount$ = this.unreadCountSubject.asObservable();

  private _unreadCount = 0;

  // SignalR Hub'ına bağlan
  startConnection(): void {
    const token = this.authService.getToken();

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl('http://localhost:5200/hubs/notifications', {
        accessTokenFactory: () => token ?? ''
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000]) // Otomatik yeniden bağlanma
      .configureLogging(signalR.LogLevel.Information)
      .build();

    // Bağlantıyı başlat
    this.hubConnection
      .start()
      .then(() => console.log('🔔 SignalR Hub bağlantısı kuruldu!'))
      .catch(err => console.error('❌ SignalR Hub bağlantı hatası:', err));

    // 🎧 Backend'den gelen bildirimleri dinle
    this.hubConnection.on('ReceiveNotification', (data: SignalRNotification) => {
      console.log('📬 Yeni bildirim alındı:', data);
      this._unreadCount++;
      this.unreadCountSubject.next(this._unreadCount);
      this.notificationSubject.next(data);
    });

    // Bağlantı koparsa log tut
    this.hubConnection.onreconnecting(error => {
      console.warn('⚠️ SignalR yeniden bağlanıyor...', error);
    });

    this.hubConnection.onreconnected(connectionId => {
      console.log('✅ SignalR yeniden bağlandı! ConnectionId:', connectionId);
    });
  }

  // Bağlantıyı kes
  stopConnection(): void {
    if (this.hubConnection) {
      this.hubConnection.stop()
        .then(() => console.log('🔕 SignalR bağlantısı kesildi.'))
        .catch(err => console.error('SignalR kapatma hatası:', err));
    }
  }

  // Okunmamış sayacını sıfırla
  resetUnreadCount(): void {
    this._unreadCount = 0;
    this.unreadCountSubject.next(0);
  }

  // Mevcut okunmamış sayıyı ata (API'den ilk yüklendiğinde)
  setUnreadCount(count: number): void {
    this._unreadCount = count;
    this.unreadCountSubject.next(count);
  }
}
