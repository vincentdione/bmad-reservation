import {
  Controller, Get, Post, Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { createBookingSchema, CreateBookingDto } from './dto/create-booking.dto';
import { bookingsFilterSchema, BookingsFilterDto } from './dto/bookings-filter.dto';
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
    return this.bookingsService.findByUser(userId, 'host', filters);
  }

  @Get(':id')
  async findById(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.bookingsService.findById(id, userId);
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
