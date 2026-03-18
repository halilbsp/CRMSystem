import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component'; // 🔥 YOL DÜZELTİLDİ
import { config } from './app/app.config.server'; // 🔥 YOL DÜZELTİLDİ

const bootstrap = () => bootstrapApplication(AppComponent, config);

export default bootstrap;