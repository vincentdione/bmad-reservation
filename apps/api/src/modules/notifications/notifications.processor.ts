import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Processor('notifications')
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job<any>) {
    const { notificationId, userId, channel, title, body } = job.data;

    this.logger.log(`Traitement notification ${notificationId}: ${title}`);

    switch (channel) {
      case 'EMAIL':
        await this.sendEmail(userId, title, body);
        break;
      case 'SMS':
        await this.sendSms(userId, body);
        break;
      case 'PUSH':
        await this.sendPush(userId, title, body);
        break;
      default:
        await this.markDelivered(notificationId);
    }

    await this.markDelivered(notificationId);
  }

  private async markDelivered(notificationId: string) {
    await this.prisma.notification.update({
      where: { id: notificationId },
      data: { deliveredAt: new Date() },
    });
  }

  private async sendEmail(userId: string, title: string, body: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.email) return;

    this.logger.log(`Email à ${user.email}: ${title}`);

    const prefs = await this.prisma.notificationPreference.findUnique({
      where: { userId },
    });
    if (prefs && !prefs.bookingUpdatesEmail) return;
  }

  private async sendSms(_userId: string, _body: string) {
    this.logger.log('SMS non implémenté');
  }

  private async sendPush(_userId: string, _title: string, _body: string) {
    this.logger.log('Push non implémenté');
  }
}
