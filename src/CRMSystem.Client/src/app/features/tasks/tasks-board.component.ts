import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaterialModule } from '../../shared/material.module';
import { TaskService, CrmTask, ActivityLog, TaskPriority } from '../../core/services/task.service';
import { SignalRService } from '../../core/services/signalr.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { Subscription } from 'rxjs';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-tasks-board',
  standalone: true,
  imports: [CommonModule, MaterialModule, FormsModule],
  template: `
    <div class="tasks-wrapper">
      <div class="header-section">
        <h2 class="page-title">Görevler ve Aktiviteler</h2>
        <p class="page-subtitle">Sistemin genel izleme ve iş yönetim paneli.</p>
      </div>

      <div class="split-board">
        
        <!-- SOL PANEL: GÖREVLER -->
        <div class="board-column tasks-panel">
          <div class="panel-header">
            <div class="title-with-icon">
              <mat-icon class="text-blue-500">task_alt</mat-icon>
              <h3>Yapılacaklar İşler</h3>
            </div>
          </div>
          
          <!-- Hızlı Görev Ekleme Formu -->
          <div class="quick-add-form">
            <div class="quick-add-inputs">
              <input type="text" [(ngModel)]="newTaskTitle" placeholder="Yeni görev ekle... (Örn: Raporu hazırla)">
              <input type="text" [(ngModel)]="newTaskDescription" placeholder="Açıklama (İsteğe bağlı)" (keyup.enter)="addTask()">
              <div style="display: flex; gap: 8px;">
                <select [(ngModel)]="newTaskPriority" style="flex: 1; padding: 10px 16px; border: 1px solid #cbd5e1; border-radius: 8px; outline: none; font-size: 0.85rem; font-family: 'Inter', sans-serif; background: #fdfdfd; cursor: pointer;">
                  <option value="0">Düşük Öncelik</option>
                  <option value="1">Orta Öncelik</option>
                  <option value="2">Yüksek Öncelik</option>
                </select>
                <input type="date" [(ngModel)]="newTaskDueDate" style="flex: 1; padding: 10px 16px; border: 1px solid #cbd5e1; border-radius: 8px; outline: none; font-size: 0.85rem; font-family: 'Inter', sans-serif; background: #fdfdfd;">
              </div>
            </div>
            <button mat-icon-button class="add-btn" (click)="addTask()" [disabled]="!newTaskTitle.trim()">
              <mat-icon>add_circle</mat-icon>
            </button>
          </div>

          <!-- Görev Listesi -->
          <div class="task-list">
            <div *ngIf="tasks.length === 0" class="empty-state">
              <mat-icon>assignment_turned_in</mat-icon>
              <p>Harika! Bekleyen hiçbir görev yok.</p>
            </div>
            
            <div class="task-card" *ngFor="let task of tasks" [class.completed]="task.isCompleted">
              <mat-checkbox [checked]="task.isCompleted" (change)="toggleComplete(task)" color="primary"></mat-checkbox>
              
              <div class="task-content">
                <span class="task-title">{{ task.title }}</span>
                <span class="task-desc" *ngIf="task.description">{{ task.description }}</span>
                <div class="task-meta">
                  <span class="due-date" [class.overdue]="isOverdue(task.dueDate) && !task.isCompleted">
                    <mat-icon>event</mat-icon> {{ formatDate(task.dueDate) }}
                  </span>
                  <span class="priority-badge" [ngClass]="getPriorityClass(task.priority)">
                    {{ getPriorityLabel(task.priority) }}
                  </span>
                </div>
              </div>

              <button mat-icon-button color="warn" (click)="deleteTask(task.id)" class="delete-task-btn" matTooltip="Sil">
                <mat-icon>delete_outline</mat-icon>
              </button>
            </div>
          </div>
        </div>

        <!-- SAĞ PANEL: AKTİVİTE AKILIŞI -->
        <div class="board-column activities-panel">
          <div class="panel-header">
            <div class="title-with-icon">
              <mat-icon class="text-emerald-500">history</mat-icon>
              <h3>Son Aktiviteler</h3>
            </div>
            <button mat-icon-button (click)="loadActivities()" matTooltip="Yenile"><mat-icon>refresh</mat-icon></button>
          </div>

          <div class="timeline">
            <div *ngIf="activities.length === 0" class="empty-state">
              <p>Henüz bir aktivite bulunmuyor.</p>
            </div>

            <div class="timeline-item" *ngFor="let log of activities">
              <div class="timeline-icon" [ngStyle]="{'background-color': getActivityBadge(log.action).bg, 'color': getActivityBadge(log.action).color}">
                <mat-icon>{{ getActivityIcon(log.action) }}</mat-icon>
              </div>
              <div class="timeline-content">
                <span class="timeline-action">{{ log.action }} <span class="timeline-entity">({{ log.entityName }})</span></span>
                <span class="timeline-details">{{ log.details }}</span>
                <span class="timeline-time">{{ formatTimeAgo(log.createdDate) }} • {{ log.userId }}</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .tasks-wrapper { padding: 16px 24px; height: calc(100vh - 64px); display: flex; flex-direction: column; overflow: hidden; background: #f8fafc; font-family: 'Inter', sans-serif;}
    .header-section { margin-bottom: 20px; flex-shrink: 0; }
    .page-title { font-size: 1.4rem; font-weight: 700; color: #1e293b; margin: 0; }
    .page-subtitle { font-size: 0.85rem; color: #64748b; margin-top: 4px; }
    
    .split-board { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; flex: 1; min-height: 0; }
    .board-column { background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); display: flex; flex-direction: column; overflow: hidden; }
    
    .panel-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid #f1f5f9; background: #fdfdfd; }
    .title-with-icon { display: flex; align-items: center; gap: 10px; }
    .title-with-icon h3 { font-size: 1rem; font-weight: 600; color: #334155; margin: 0; }
    .text-blue-500 { color: #3b82f6; }
    .text-emerald-500 { color: #10b981; }

    /* SOL PANEL: GÖREVLER */
    .quick-add-form { display: flex; align-items: stretch; padding: 16px; border-bottom: 1px solid #f1f5f9; background: #fafafa; }
    .quick-add-inputs { display: flex; flex-direction: column; gap: 8px; flex: 1; margin-right: 8px; }
    .quick-add-inputs input { width: 100%; padding: 10px 16px; border: 1px solid #cbd5e1; border-radius: 8px; outline: none; font-size: 0.9rem; transition: border-color 0.2s; box-sizing: border-box; }
    .quick-add-inputs input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
    .add-btn { color: #3b82f6; align-self: center; }

    .task-list { padding: 16px; display: flex; flex-direction: column; gap: 12px; overflow-y: auto; flex: 1; }
    .task-card { display: flex; align-items: flex-start; padding: 14px; border: 1px solid #e2e8f0; border-radius: 8px; background: #ffffff; transition: transform 0.2s, box-shadow 0.2s; }
    .task-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); border-color: #cbd5e1; }
    .task-card.completed { opacity: 0.6; background: #f8fafc; }
    .task-card.completed .task-title { text-decoration: line-through; color: #94a3b8; }
    .task-content { flex: 1; margin-left: 12px; display: flex; flex-direction: column; }
    .task-title { font-size: 0.95rem; font-weight: 600; color: #1e293b; }
    .task-desc { font-size: 0.8rem; color: #64748b; margin-top: 4px; }
    .task-meta { display: flex; gap: 16px; margin-top: 10px; align-items: center; }
    .due-date { font-size: 0.75rem; color: #64748b; display: flex; align-items: center; gap: 4px; }
    .due-date mat-icon { font-size: 14px; width: 14px; height: 14px; }
    .due-date.overdue { color: #ef4444; font-weight: 600; }
    
    .priority-badge { font-size: 0.65rem; padding: 2px 8px; border-radius: 12px; font-weight: 600; text-transform: uppercase; }
    .priority-low { background: #f1f5f9; color: #64748b; }
    .priority-medium { background: #fef3c7; color: #d97706; }
    .priority-high { background: #fee2e2; color: #dc2626; }
    .delete-task-btn { opacity: 0; transition: opacity 0.2s; transform: scale(0.9); }
    .task-card:hover .delete-task-btn { opacity: 1; }

    /* SAĞ PANEL: AKTİVİTELER (TIMELINE) */
    .timeline { padding: 20px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 24px; position: relative;}
    .timeline::before { content: ''; position: absolute; left: 34px; top: 20px; bottom: 20px; width: 2px; background: #e2e8f0; z-index: 1; }
    .timeline-item { display: flex; gap: 16px; position: relative; z-index: 2;}
    .timeline-icon { width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 4px #ffffff; flex-shrink: 0;}
    .timeline-icon mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .timeline-content { display: flex; flex-direction: column; padding-top: 2px; }
    .timeline-action { font-size: 0.85rem; font-weight: 600; color: #1e293b; }
    .timeline-entity { color: #64748b; font-weight: 400; font-size: 0.75rem; }
    .timeline-details { font-size: 0.8rem; color: #475569; margin-top: 4px; line-height: 1.4; }
    .timeline-time { font-size: 0.7rem; color: #94a3b8; margin-top: 6px; }

    .empty-state { padding: 40px 20px; text-align: center; color: #94a3b8; display: flex; flex-direction: column; align-items: center; gap: 12px; }
    .empty-state mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.5; }
    
    /* İnce Scrollbar */
    .task-list::-webkit-scrollbar, .timeline::-webkit-scrollbar { width: 6px; }
    .task-list::-webkit-scrollbar-track, .timeline::-webkit-scrollbar-track { background: transparent; }
    .task-list::-webkit-scrollbar-thumb, .timeline::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
  `]
})
export class TasksBoardComponent implements OnInit, OnDestroy {
  taskService = inject(TaskService);
  signalRService = inject(SignalRService);
  snackBar = inject(MatSnackBar);
  dialog = inject(MatDialog);
  cdr = inject(ChangeDetectorRef);

  tasks: CrmTask[] = [];
  activities: ActivityLog[] = [];
  newTaskTitle = '';
  newTaskDescription = '';
  newTaskPriority = '1';
  newTaskDueDate = '';
  private sub!: Subscription;

  ngOnInit() {
    this.loadTasks();
    this.loadActivities();

    // SignalR'dan mesaj geldiğinde sayfayı güncelle
    if (this.signalRService.notification$) {
      this.sub = this.signalRService.notification$.subscribe(() => {
        this.loadTasks();
        this.loadActivities();
      });
    }
  }

  ngOnDestroy() {
    if (this.sub) this.sub.unsubscribe();
  }

  loadTasks() {
    this.taskService.getTasks().subscribe({
      next: (res) => { this.tasks = res; this.cdr.detectChanges(); },
      error: () => this.snackBar.open('Görevler yüklenirken hata oluştu!', 'Kapat', {duration: 3000})
    });
  }

  loadActivities() {
    this.taskService.getAllActivities().subscribe({
      next: (res) => { this.activities = res.slice(0, 30); this.cdr.detectChanges(); }, // Son 30
      error: () => {}
    });
  }

  addTask() {
    if (!this.newTaskTitle.trim()) return;
    
    const partialTask: any = {
      title: this.newTaskTitle,
      description: this.newTaskDescription,
      isCompleted: false,
      priority: parseInt(this.newTaskPriority, 10)
    };

    if (this.newTaskDueDate) {
      partialTask.dueDate = new Date(this.newTaskDueDate).toISOString();
    }

    this.taskService.createTask(partialTask).subscribe({
      next: () => {
        this.newTaskTitle = '';
        this.newTaskDescription = '';
        this.newTaskPriority = '1';
        this.newTaskDueDate = '';
        this.snackBar.open('Görev eklendi!', 'Kapat', {duration: 2000});
        this.loadTasks();
        this.loadActivities();
      },
      error: () => this.snackBar.open('Hata oluştu!', 'Kapat', {duration: 3000})
    });
  }

  toggleComplete(task: CrmTask) {
    this.taskService.toggleComplete(task.id).subscribe({
      next: () => {
        this.loadTasks();
        this.loadActivities();
      }
    });
  }

  deleteTask(id: string) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Görevi Sil',
        message: 'Görevi silmek istediğinize emin misiniz?',
        confirmTitle: 'Sil',
        cancelTitle: 'Vazgeç'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.taskService.deleteTask(id).subscribe({
          next: () => {
            this.snackBar.open('Görev silindi.', 'Kapat', {duration: 2000});
            this.loadTasks();
            this.loadActivities();
          }
        });
      }
    });
  }

  getPriorityLabel(priority: any): string {
    if (priority === 2 || priority === 'High') return 'Yüksek';
    if (priority === 1 || priority === 'Medium') return 'Orta';
    return 'Düşük';
  }

  getPriorityClass(priority: any): string {
    if (priority === 2 || priority === 'High') return 'priority-high';
    if (priority === 1 || priority === 'Medium') return 'priority-medium';
    return 'priority-low';
  }

  isOverdue(dateStr: string): boolean {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date() && new Date(dateStr).toDateString() !== new Date().toDateString();
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  formatTimeAgo(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dk önce`;
    if (diffHours < 24) return `${diffHours} saat önce`;
    if (diffDays < 7) return `${diffDays} gün önce`;
    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute:'2-digit' });
  }

  getActivityIcon(action: string): string {
    if (action.includes('Eklendi')) return 'add_task';
    if (action.includes('Oluşturuldu')) return 'add_circle';
    if (action.includes('Güncellendi') || action.includes('Değişti')) return 'edit_note';
    if (action.includes('Silindi')) return 'delete';
    if (action.includes('Tamamlandı')) return 'check_circle';
    if (action.includes('Açıldı')) return 'undo';
    return 'history';
  }

  getActivityBadge(action: string): { bg: string; color: string } {
    if (action.includes('Eklendi') || action.includes('Oluşturuldu')) return { bg: '#dcfce7', color: '#16a34a' }; // Yeşil
    if (action.includes('Güncellendi') || action.includes('Değişti')) return { bg: '#dbeafe', color: '#2563eb' }; // Mavi
    if (action.includes('Silindi')) return { bg: '#fee2e2', color: '#dc2626' }; // Kırmızı
    if (action.includes('Tamamlandı')) return { bg: '#cffafe', color: '#0891b2' }; // Turkuaz
    if (action.includes('Açıldı')) return { bg: '#fef3c7', color: '#d97706' }; // Sarı
    return { bg: '#f1f5f9', color: '#64748b' }; // Gri
  }
}
