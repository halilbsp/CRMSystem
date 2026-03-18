import 'zone.js';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config'; // 🔥 YOL DÜZELTİLDİ
import { AppComponent } from './app/app.component'; // 🔥 YOL DÜZELTİLDİ

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));