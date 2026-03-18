import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialModule } from '../../shared/material.module';
import { CustomerService } from '../../core/services/customer.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MaterialModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'] // Eğer varsa
})
export class DashboardComponent implements OnInit {
  private customerService = inject(CustomerService);

  stats = {
    totalCustomers: 0,
    activeCustomers: 0,
    passiveCustomers: 0
  };

  ngOnInit(): void {
    this.loadStats();
  }

  loadStats(): void {
    this.customerService.getCustomerStats().subscribe({
      next: (data) => this.stats = data,
      error: (err) => console.error('İstatistik yükleme hatası:', err)
    });
  }
}