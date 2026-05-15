import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(private readonly prisma: PrismaService) {}

  async handleStripeEvent(event: any) {
    switch (event.type) {
      case 'payment_intent.succeeded':
        return this.handlePaymentIntentSucceeded(event.data.object);

      case 'payment_intent.payment_failed':
        return this.handlePaymentIntentFailed(event.data.object);

      case 'charge.refunded':
        return this.handleChargeRefunded(event.data.object);

      case 'checkout.session.completed':
        return this.handleCheckoutSessionCompleted(event.data.object);

      default:
        this.logger.log(`Événement Stripe ignoré: ${event.type}`);
        return { received: true };
    }
  }

  private async handlePaymentIntentSucceeded(paymentIntent: any) {
    const payment = await this.prisma.payment.findUnique({
      where: { stripePaymentIntentId: paymentIntent.id },
      include: { booking: true },
    });
    if (!payment) {
      this.logger.warn(`Paiement introuvable pour PI: ${paymentIntent.id}`);
      return { received: true };
    }

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'CAPTURED',
        stripeChargeId: paymentIntent.latest_charge,
        capturedAt: new Date(),
      },
    });

    await this.prisma.booking.update({
      where: { id: payment.bookingId },
      data: { status: 'CONFIRMED', confirmedAt: new Date() },
    });

    this.logger.log(`Réservation ${payment.bookingId} confirmée`);
    return { received: true };
  }

  private async handlePaymentIntentFailed(paymentIntent: any) {
    const payment = await this.prisma.payment.findUnique({
      where: { stripePaymentIntentId: paymentIntent.id },
    });
    if (!payment) {
      this.logger.warn(`Paiement introuvable pour PI échoué: ${paymentIntent.id}`);
      return { received: true };
    }

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'FAILED',
        failedAt: new Date(),
        failureReason: paymentIntent.last_payment_error?.message,
      },
    });

    return { received: true };
  }

  private async handleChargeRefunded(charge: any) {
    const payment = await this.prisma.payment.findFirst({
      where: { stripeChargeId: charge.id },
      include: { booking: true },
    });
    if (!payment) {
      this.logger.warn(`Paiement introuvable pour charge refund: ${charge.id}`);
      return { received: true };
    }

    const refundAmount = charge.amount_refunded / 100;
    const isFullRefund = refundAmount >= Number(payment.amount);

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
        refundAmount,
        refundedAt: new Date(),
        stripeRefundId: charge.refunds?.data?.[0]?.id,
      },
    });

    await this.prisma.booking.update({
      where: { id: payment.bookingId },
      data: {
        status: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
        refundAmount,
      },
    });

    return { received: true };
  }

  private async handleCheckoutSessionCompleted(session: any) {
    if (session.payment_intent) {
      const existing = await this.prisma.payment.findUnique({
        where: { stripePaymentIntentId: session.payment_intent },
      });
      if (!existing) {
        this.logger.warn(`Session sans paiement existant: ${session.id}`);
      }
    }
    return { received: true };
  }
}
