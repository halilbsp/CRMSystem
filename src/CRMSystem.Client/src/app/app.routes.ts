import { Routes } from '@angular/router';
import { LoginComponent } from './features/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { CustomerListComponent } from './features/customers/customer-list/customer-list.component';
import { DealsBoardComponent } from './features/deals/deals-board.component';
import { TasksBoardComponent } from './features/tasks/tasks-board.component';
import { MarketingBoardComponent } from './features/marketing/marketing-board.component';
import { CasesBoardComponent } from './features/cases/cases-board.component';
import { ReportsBoardComponent } from './features/reports/reports-board.component';
import { SettingsBoardComponent } from './features/settings/settings-board.component';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { 
    path: 'dashboard', 
    component: DashboardComponent,
    canActivate: [authGuard]
  },
  { 
    path: 'customers', 
    component: CustomerListComponent,
    canActivate: [authGuard]
  },
  { 
    path: 'deals', 
    component: DealsBoardComponent,
    canActivate: [authGuard]
  },
  { path: 'tasks', component: TasksBoardComponent, canActivate: [authGuard] },
  { path: 'marketing', component: MarketingBoardComponent, canActivate: [authGuard] },
  { path: 'cases', component: CasesBoardComponent, canActivate: [authGuard] },
  { path: 'reports', component: ReportsBoardComponent, canActivate: [authGuard] },
  { path: 'settings', component: SettingsBoardComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'login' }
];