import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface SearchResult {
    id: string;
    type: 'Customer' | 'Deal';
    title: string;
    subtitle: string;
}

@Injectable({
    providedIn: 'root'
})
export class SearchService {
    private http = inject(HttpClient);
    // 🌟 Backend API portun 5200'dü, oraya istek atıyoruz.
    private apiUrl = 'http://localhost:5200/api/search';

    search(query: string): Observable<SearchResult[]> {
        if (!query.trim()) {
            return of([]);
        }

        return this.http.get<SearchResult[]>(`${this.apiUrl}?q=${query}`).pipe(
            catchError(err => {
                console.error('Arama hatası:', err);
                return of([]); // Hata olursa sistemi çökertme, boş liste dön
            })
        );
    }
}