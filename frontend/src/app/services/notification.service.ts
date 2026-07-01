import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Notification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
  autoClose: boolean;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly messages$ = new BehaviorSubject<Notification[]>([]);

  getNotifications(): Observable<Notification[]> {
    return this.messages$.asObservable();
  }

  success(message: string): void {
    this.addNotification(message, 'success');
  }

  error(message: string): void {
    this.addNotification(message, 'error');
  }

  info(message: string): void {
    this.addNotification(message, 'info');
  }

  dismiss(id: string): void {
    const current = this.messages$.getValue();
    this.messages$.next(current.filter((n) => n.id !== id));
  }

  private addNotification(
    message: string,
    type: 'success' | 'error' | 'info'
  ): void {
    const notification: Notification = {
      id: this.generateId(),
      message,
      type,
      autoClose: true
    };

    const current = this.messages$.getValue();
    this.messages$.next([...current, notification]);

    if (notification.autoClose) {
      setTimeout(() => {
        this.dismiss(notification.id);
      }, 5000);
    }
  }

  private generateId(): string {
    return `notif-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
}
