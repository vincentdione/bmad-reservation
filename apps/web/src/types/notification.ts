export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'SMS' | 'PUSH';

export interface Notification {
  id: string;
  userId: string;
  type: string;
  channel: NotificationChannel;
  priority: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  actionUrl: string | null;
  readAt: string | null;
  clickedAt: string | null;
  sentAt: string | null;
  createdAt: string;
}
