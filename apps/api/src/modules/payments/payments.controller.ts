import { Controller, Get, Post, Delete, Param, Body } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CurrentUser } from '../../core/decorators/current-user.decorator';

@Controller({ path: 'payments', version: '1' })
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('methods')
  async getPaymentMethods(@CurrentUser('sub') userId: string) {
    return this.paymentsService.getPaymentMethods(userId);
  }

  @Post('methods')
  async addPaymentMethod(
    @CurrentUser('sub') userId: string,
    @Body() dto: { type: string; last4?: string; brand?: string; stripeMethodId?: string },
  ) {
    return this.paymentsService.addPaymentMethod(userId, dto);
  }

  @Delete('methods/:id')
  async deletePaymentMethod(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.paymentsService.deletePaymentMethod(id, userId);
  }

  @Get('payouts')
  async getPayouts(@CurrentUser('sub') userId: string) {
    return this.paymentsService.getPayouts(userId);
  }

  @Get('payouts/methods')
  async getPayoutMethods(@CurrentUser('sub') userId: string) {
    return this.paymentsService.getPayoutMethods(userId);
  }

  @Post('payouts/methods')
  async addPayoutMethod(
    @CurrentUser('sub') userId: string,
    @Body() dto: { type: string; bankName?: string; accountNumber?: string; phoneNumber?: string; network?: string },
  ) {
    return this.paymentsService.addPayoutMethod(userId, dto);
  }

  @Get(':bookingId')
  async getPayment(@Param('bookingId') bookingId: string) {
    return this.paymentsService.getPayment(bookingId);
  }
}
