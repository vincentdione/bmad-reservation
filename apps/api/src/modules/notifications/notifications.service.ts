import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('notifications') private readonly notificationQueue: Queue,
  ) {}

  async send(userId: string, data: {
    type: string;
    title: string;
    body: string;
    channel?: string;
    priority?: string;
    actionUrl?: string;
    data?: any;
  }) {
    const notification = await this.prisma.notification.create({
      data: {
        userId,
        type: data.type,
        title: data.title,
        body: data.body,
        channel: (data.channel as any) || 'IN_APP',
        priority: data.priority || 'NORMAL',
        actionUrl: data.actionUrl,
        data: data.data || {},
      },
    });

    await this.notificationQueue.add('send', {
      notificationId: notification.id,
      userId,
      channel: data.channel || 'IN_APP',
      title: data.title,
      body: data.body,
    });

    return notification;
  }

  async findByUser(userId: string, cursor?: string, limit = 20) {
    const take = Number(limit) + 1;
    const notifications = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = notifications.length > Number(limit);
    const items = hasMore ? notifications.slice(0, Number(limit)) : notifications;
    return {
      data: items,
      meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore },
    };
  }

  async markAsRead(notificationId: string, userId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });
    if (!notification) return null;

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { readAt: new Date() },
    });
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { success: true };
  }

  async getUnreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: { userId, readAt: null },
    });
    return { count };
  }
}
