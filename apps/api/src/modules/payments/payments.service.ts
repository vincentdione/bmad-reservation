import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { ConfigService } from '../../core/config/config.service';
import { CacheService } from '../../core/redis/cache.service';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly cache: CacheService,
  ) {}

  async getPaymentMethods(userId: string) {
    return this.prisma.paymentMethod.findMany({ where: { userId } });
  }

  async addPaymentMethod(userId: string, dto: { type: string; last4?: string; brand?: string; stripeMethodId?: string }) {
    const existingMethods = await this.prisma.paymentMethod.count({ where: { userId } });

    return this.prisma.paymentMethod.create({
      data: {
        userId,
        type: dto.type,
        last4: dto.last4,
        brand: dto.brand,
        stripeMethodId: dto.stripeMethodId,
        isDefault: existingMethods === 0,
      },
    });
  }

  async deletePaymentMethod(methodId: string, userId: string) {
    const method = await this.prisma.paymentMethod.findFirst({
      where: { id: methodId, userId },
    });
    if (!method) throw new BadRequestException('Méthode de paiement introuvable');
    await this.prisma.paymentMethod.delete({ where: { id: methodId } });
  }

  async getPayoutMethods(userId: string) {
    return this.prisma.payoutMethod.findMany({ where: { userId } });
  }

  async addPayoutMethod(userId: string, dto: { type: string; bankName?: string; accountNumber?: string; phoneNumber?: string; network?: string }) {
    const existing = await this.prisma.payoutMethod.count({ where: { userId } });

    return this.prisma.payoutMethod.create({
      data: {
        userId,
        type: dto.type,
        bankName: dto.bankName,
        accountNumber: dto.accountNumber,
        phoneNumber: dto.phoneNumber,
        network: dto.network,
        isDefault: existing === 0,
      },
    });
  }

  async getPayouts(userId: string) {
    return this.prisma.payout.findMany({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
    });
  }

  async getPayment(bookingId: string) {
    return this.prisma.payment.findUnique({
      where: { bookingId },
    });
  }
}
