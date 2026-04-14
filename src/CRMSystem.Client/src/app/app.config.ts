import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient, withInterceptors } from '@angular/common/http'; // 🌟 withInterceptors eklendi!
import { jwtInterceptor } from './core/interceptors/jwt.interceptor'; // 🌟 Senin yazdığın güvenlik görevlisi!

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideAnimations(),
    // 🌟 API motoruna Interceptor'ı (Filtreyi) taktık! Artık giden her isteğe token eklenecek.
    provideHttpClient(withInterceptors([jwtInterceptor])) 
  ]
};