import {
  Controller, Get, Post, Patch, Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { createBookingSchema, CreateBookingDto } from './dto/create-booking.dto';
import { bookingsFilterSchema, BookingsFilterDto } from './dto/bookings-filter.dto';
import { updateBookingSchema, UpdateBookingDto } from './dto/update-booking.dto';
import { checkoutSchema, CheckoutDto } from './dto/checkout.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { CurrentUser } from '../../core/decorators/current-user.decorator';

@Controller({ path: 'bookings', version: '1' })
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  async create(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(createBookingSchema)) dto: CreateBookingDto,
  ) {
    return this.bookingsService.create(userId, dto);
  }

  @Get()
  async myBookings(
    @CurrentUser('sub') userId: string,
    @Query(new ZodValidationPipe(bookingsFilterSchema)) filters: BookingsFilterDto,
  ) {
    return this.bookingsService.findByUser(userId, 'guest', filters);
  }

  @Get('host')
  async hostBookings(
    @CurrentUser('sub') userId: string,
    @Query(new ZodValidationPipe(bookingsFilterSchema)) filters: BookingsFilterDto,
  ) {
    return this.bookingsService.findByHost(userId, filters);
  }

  @Get('checkout-data')
  async getCheckoutData(
    @Query('propertyId') propertyId: string,
    @Query('checkIn') checkIn: string,
    @Query('checkOut') checkOut: string,
    @Query('guestsCount') guestsCount: string,
  ) {
    return this.bookingsService.getCheckoutData(
      propertyId, new Date(checkIn), new Date(checkOut), Number(guestsCount),
    );
  }

  @Post('checkout')
  async checkout(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(checkoutSchema)) dto: CheckoutDto,
  ) {
    return this.bookingsService.createFromCheckout(userId, dto);
  }

  @Get(':id')
  async findById(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.bookingsService.findById(id, userId);
  }

  @Patch(':id')
  async modify(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(updateBookingSchema)) dto: UpdateBookingDto,
  ) {
    return this.bookingsService.modify(id, userId, dto);
  }

  @Post(':id/confirm')
  async confirm(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.bookingsService.confirm(id, userId);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancel(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Body('reason') reason?: string,
  ) {
    return this.bookingsService.cancel(id, userId, reason);
  }
}
