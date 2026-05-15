import {
  Injectable, NotFoundException, BadRequestException, ForbiddenException, Logger,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../core/database/prisma.service';
import { CacheService } from '../../core/redis/cache.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingsFilterDto } from './dto/bookings-filter.dto';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async create(guestId: string, dto: CreateBookingDto) {
    const property = await this.prisma.property.findFirst({
      where: { id: dto.propertyId, status: 'PUBLISHED', deletedAt: null },
    });
    if (!property) throw new NotFoundException('Propriété introuvable');
    if (property.ownerId === guestId) {
      throw new BadRequestException('Vous ne pouvez pas réserver votre propre bien');
    }
    if (dto.guests > property.maxGuests) {
      throw new BadRequestException(`Maximum ${property.maxGuests} voyageurs`);
    }

    const nights = this.calculateNights(dto.checkIn, dto.checkOut);
    if (nights < property.minNights) {
      throw new BadRequestException(`Minimum ${property.minNights} nuits`);
    }

    const available = await this.checkAvailability(dto.propertyId, dto.checkIn, dto.checkOut);
    if (!available) {
      throw new BadRequestException('Ces dates ne sont pas disponibles');
    }

    const pricing = await this.calculatePrice(dto.propertyId, dto.checkIn, dto.checkOut);
    const bookingCode = `BK-${Date.now().toString(36).toUpperCase()}`;
    const serviceFee = Number((Number(pricing.subtotal) * 0.10).toFixed(2));

    const booking = await this.prisma.booking.create({
      data: {
        propertyId: dto.propertyId,
        guestId,
        status: 'PENDING',
        bookingCode,
        checkIn: dto.checkIn,
        checkOut: dto.checkOut,
        guestsCount: dto.guests,
        nightsCount: nights,
        nightlyPrice: pricing.nightlyPrice,
        cleaningFee: pricing.cleaningFee || 0,
        serviceFee,
        subtotal: pricing.subtotal,
        totalAmount: pricing.total,
        cancellationPolicy: property.cancellationPolicy,
        guestMessage: dto.message,
      },
      include: {
        property: {
          include: { owner: { select: { id: true } }, media: { where: { isCover: true }, take: 1 } },
        },
      },
    });

    // Invalidate cache
    await this.cache.delPattern(`availability:${dto.propertyId}:*`);
    this.logger.log(`Réservation créée: ${booking.id}`);

    return booking;
  }

  async confirm(bookingId: string, hostId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { property: { select: { ownerId: true } } },
    });
    if (!booking) throw new NotFoundException('Réservation introuvable');
    if (booking.property.ownerId !== hostId) throw new ForbiddenException('Non autorisé');
    if (booking.status !== 'PENDING') throw new BadRequestException('Impossible de confirmer');

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CONFIRMED', confirmedAt: new Date() },
      include: {
        property: { include: { media: { where: { isCover: true }, take: 1 } } },
        guest: { select: { id: true, profile: { select: { firstName: true } } } },
      },
    });

    await this.invalidateAvailabilityCache(booking.propertyId);
    return updated;
  }

  async cancel(bookingId: string, userId: string, reason?: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { property: { select: { ownerId: true, cancellationPolicy: true } } },
    });
    if (!booking) throw new NotFoundException('Réservation introuvable');

    const isGuest = booking.guestId === userId;
    const isHost = booking.property.ownerId === userId;
    if (!isGuest && !isHost) throw new ForbiddenException('Non autorisé');
    if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
      throw new BadRequestException('Réservation déjà terminée ou annulée');
    }

    const refundAmount = this.calculateRefund(
      booking.cancellationPolicy,
      booking.checkIn,
      Number(booking.totalAmount),
    );

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: refundAmount === Number(booking.totalAmount) ? 'REFUNDED' : 'CANCELLED',
        cancelledAt: new Date(),
        cancelledBy: isGuest ? 'guest' : 'host',
        cancellationReason: reason,
        refundAmount,
      },
    });

    await this.invalidateAvailabilityCache(booking.propertyId);
    this.logger.log(`Réservation annulée: ${bookingId}`);
    return updated;
  }

  async complete(bookingId: string) {
    return this.prisma.booking.update({
      where: { id: bookingId, status: 'CONFIRMED' },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });
  }

  async findByUser(userId: string, role: 'guest' | 'host', filters: BookingsFilterDto) {
    const where: any = role === 'guest' ? { guestId: userId } : { property: { ownerId: userId } };
    if (filters.status) where.status = filters.status;
    where.deletedAt = null;

    const bookings = await this.prisma.booking.findMany({
      where,
      include: {
        property: {
          select: { id: true, title: true, slug: true, city: true, media: { where: { isCover: true }, take: 1 } },
        },
        guest: { select: { id: true, profile: { select: { firstName: true, avatarUrl: true } } } },
        review: { select: { id: true, status: true } },
      },
      orderBy: { createdAt: filters.order },
      take: filters.limit + 1,
      ...(filters.cursor ? { cursor: { id: filters.cursor }, skip: 1 } : {}),
    });

    const hasMore = bookings.length > filters.limit;
    const items = hasMore ? bookings.slice(0, filters.limit) : bookings;

    return {
      data: items,
      meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore },
    };
  }

  async findById(bookingId: string, userId: string) {
    const booking = await this.prisma.booking.findFirst({
      where: { id: bookingId, deletedAt: null },
      include: {
        property: {
          include: {
            media: true,
            owner: { select: { id: true, profile: { select: { firstName: true, avatarUrl: true } } } },
          },
        },
        payment: true,
        review: true,
        guest: { select: { id: true, profile: { select: { firstName: true, avatarUrl: true } } } },
      },
    });
    if (!booking) throw new NotFoundException('Réservation introuvable');

    const isGuest = booking.guestId === userId;
    const isHost = booking.property.ownerId === userId;
    if (!isGuest && !isHost) throw new ForbiddenException('Non autorisé');
    return booking;
  }

  private async checkAvailability(propertyId: string, checkIn: Date, checkOut: Date): Promise<boolean> {
    try {
      const result: any = await this.prisma.$queryRaw`
        SELECT EXISTS (
          SELECT 1 FROM bookings
          WHERE property_id = ${propertyId}::uuid
            AND status IN ('PENDING', 'CONFIRMED')
            AND deleted_at IS NULL
            AND check_in < ${checkOut}::date
            AND check_out > ${checkIn}::date
        ) AS has_conflict
      `;
      return !result[0]?.has_conflict;
    } catch {
      return true; // Fallback to allow
    }
  }

  private async calculatePrice(propertyId: string, checkIn: Date, checkOut: Date) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) throw new NotFoundException();

    const nights = this.calculateNights(checkIn, checkOut);
    const nightlyPrice = Number(property.basePrice);
    const subtotal = nightlyPrice * nights;
    const cleaningFee = property.cleaningFee ? Number(property.cleaningFee) : 0;
    const total = subtotal + cleaningFee;

    return { nightlyPrice, subtotal, cleaningFee, total };
  }

  private calculateNights(checkIn: Date, checkOut: Date): number {
    return Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
  }

  private calculateRefund(policy: string, checkIn: Date, totalAmount: number): number {
    const daysUntilCheckIn = Math.ceil((checkIn.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    switch (policy) {
      case 'FLEXIBLE': return daysUntilCheckIn >= 1 ? totalAmount : totalAmount * 0.5;
      case 'MODERATE': return daysUntilCheckIn >= 5 ? totalAmount : daysUntilCheckIn >= 1 ? totalAmount * 0.5 : 0;
      case 'STRICT': return daysUntilCheckIn >= 7 ? totalAmount * 0.5 : daysUntilCheckIn >= 1 ? totalAmount * 0.25 : 0;
      default: return 0;
    }
  }

  async autoCompleteOverdue(): Promise<number> {
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const result = await this.prisma.booking.updateMany({
      where: {
        status: 'CONFIRMED',
        checkOut: { lt: todayMidnight },
        deletedAt: null,
      },
      data: {
        status: 'COMPLETED',
        completedAt: now,
      },
    });

    if (result.count > 0) {
      this.logger.log(`${result.count} réservation(s) marquée(s) comme terminée(s) automatiquement`);
    }

    return result.count;
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleAutoCompleteCron() {
    this.logger.log('Exécution du cron d\'auto-complétion des réservations...');
    const count = await this.autoCompleteOverdue();
    this.logger.log(`Cron terminé : ${count} réservation(s) complétée(s)`);
  }

  private async invalidateAvailabilityCache(propertyId: string) {
    await this.cache.delPattern(`availability:${propertyId}:*`);
    await this.cache.delPattern(`property:${propertyId}`);
  }
}
