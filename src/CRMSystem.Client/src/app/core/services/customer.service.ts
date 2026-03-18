import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// Yeni veri modelimiz (MongoDB ID'si ile birlikte)
export interface Customer {
  id?: string;
  name: string;
  company: string;
  email: string;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private http = inject(HttpClient);
  
  // ⚠️ DİKKAT: Terminalinde dotnet run yazdıktan sonra çıkan "Now listening on: https://localhost:XXXX" adresindeki port numarasını buraya yazmalısın!
  private apiUrl = 'http://localhost:5200/api/customers'; 

  getCustomers(): Observable<Customer[]> {
    return this.http.get<Customer[]>(this.apiUrl);
  }

  createCustomer(customer: Customer): Observable<any> {
    return this.http.post(this.apiUrl, customer);
  }

  updateCustomer(id: string, customer: Customer): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, customer);
  }

  deleteCustomer(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  getCustomerStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/stats`);
  }
}