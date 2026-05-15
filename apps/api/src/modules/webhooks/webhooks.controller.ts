import { Controller, Post, Req, Headers, Logger, HttpCode, ServiceUnavailableException } from '@nestjs/common';
import { Request } from 'express';
import { WebhooksService } from './webhooks.service';
import { Public } from '../../core/decorators/public.decorator';
import Stripe from 'stripe';

import { VERSION_NEUTRAL } from '@nestjs/common';

@Controller({ path: 'webhooks', version: VERSION_NEUTRAL })
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);
  private _stripe: Stripe | null = null;

  constructor(private readonly webhooksService: WebhooksService) {}

  private get stripe(): Stripe {
    if (!this._stripe) {
      const key = process.env.STRIPE_SECRET_KEY;
      if (!key) throw new ServiceUnavailableException('Stripe non configuré');
      this._stripe = new Stripe(key, { apiVersion: '2025-02-24.acacia' });
    }
    return this._stripe;
  }

  @Public()
  @Post('stripe')
  @HttpCode(200)
  async handleStripeWebhook(
    @Req() req: Request,
    @Headers('stripe-signature') signature: string,
  ) {
    if (!signature) {
      this.logger.warn('Webhook Stripe sans signature');
      return { received: true };
    }

    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(
        (req as any).rawBody as Buffer,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET || '',
      );
    } catch (err: any) {
      this.logger.error(`Signature Stripe invalide: ${err.message}`);
      return { received: true };
    }

    this.logger.log(`Webhook Stripe reçu: ${event.type}`);
    return this.webhooksService.handleStripeEvent(event);
  }
}
