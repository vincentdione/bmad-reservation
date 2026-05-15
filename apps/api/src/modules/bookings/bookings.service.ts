import {
  Injectable, NotFoundException, BadRequestException, ForbiddenException, Logger,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../core/database/prisma.service';
import { CacheService } from '../../core/redis/cache.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingsFilterDto } from './dto/bookings-filter.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { CheckoutDto } from './dto/checkout.dto';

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

    const availability = await this.checkAvailability(dto.propertyId, dto.checkIn, dto.checkOut);
    if (!availability.available) {
      throw new BadRequestException(availability.message);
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

    if (filters.propertyId) {
      if (role === 'host') {
        where.propertyId = filters.propertyId;
      } else {
        where.property = { ...(where.property || {}), id: filters.propertyId };
      }
    }
    if (filters.dateFrom || filters.dateTo) {
      where.checkIn = {};
      if (filters.dateFrom) where.checkIn.gte = filters.dateFrom;
      if (filters.dateTo) where.checkIn.lte = filters.dateTo;
    }

    const bookings = await this.prisma.booking.findMany({
      where,
      include: {
        property: {
          select: { id: true, title: true, slug: true, city: true, media: { where: { isCover: true }, take: 1 } },
        },
        guest: { select: { id: true, profile: { select: { firstName: true, lastName: true, avatarUrl: true } } } },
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

  /**
   * Récupère toutes les réservations pour les propriétés d'un hôte
   */
  async findByHost(hostId: string, filters: BookingsFilterDto) {
    return this.findByUser(hostId, 'host', filters);
  }

  /**
   * Permet à un voyageur de modifier sa réservation
   */
  async modify(bookingId: string, userId: string, dto: UpdateBookingDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { property: true },
    });
    if (!booking) throw new NotFoundException('Réservation introuvable');
    if (booking.guestId !== userId) throw new ForbiddenException('Non autorisé');
    if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
      throw new BadRequestException('La réservation ne peut plus être modifiée');
    }
    if (new Date(booking.checkIn) <= new Date()) {
      throw new BadRequestException('Le séjour a déjà commencé, modification impossible');
    }

    const newCheckIn = dto.checkIn || booking.checkIn;
    const newCheckOut = dto.checkOut || booking.checkOut;
    const newGuestsCount = dto.guestsCount || booking.guestsCount;

    if (newGuestsCount > booking.property.maxGuests) {
      throw new BadRequestException(`Maximum ${booking.property.maxGuests} voyageurs`);
    }

    const nights = this.calculateNights(newCheckIn, newCheckOut);
    if (nights < booking.property.minNights) {
      throw new BadRequestException(`Minimum ${booking.property.minNights} nuits`);
    }

    if (dto.checkIn || dto.checkOut) {
      const availability = await this.checkAvailability(
        booking.propertyId, newCheckIn, newCheckOut, bookingId,
      );
      if (!availability.available) {
        throw new BadRequestException(availability.message);
      }
    }

    const pricing = await this.calculatePrice(booking.propertyId, newCheckIn, newCheckOut);
    const serviceFee = Number((Number(pricing.subtotal) * 0.10).toFixed(2));
    const newTotal = Number(pricing.subtotal) + (pricing.cleaningFee || 0) + serviceFee;

    const modification = await this.prisma.bookingModification.create({
      data: {
        bookingId,
        previousCheckIn: booking.checkIn,
        previousCheckOut: booking.checkOut,
        previousGuestsCount: booking.guestsCount,
        newCheckIn,
        newCheckOut,
        newGuestsCount,
        previousTotal: booking.totalAmount,
        newTotal,
        reason: dto.reason,
        status: 'PENDING',
      },
    });

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        checkIn: newCheckIn,
        checkOut: newCheckOut,
        guestsCount: newGuestsCount,
        nightsCount: nights,
        nightlyPrice: pricing.nightlyPrice,
        cleaningFee: pricing.cleaningFee || 0,
        serviceFee,
        subtotal: pricing.subtotal,
        totalAmount: newTotal,
      },
      include: {
        property: { select: { id: true, title: true, slug: true, city: true } },
      },
    });

    await this.invalidateAvailabilityCache(booking.propertyId);
    this.logger.log(`Réservation modifiée: ${bookingId} -> modification ${modification.id}`);

    return { booking: updated, modification };
  }

  /**
   * Calcule le détail des prix pour l'affichage checkout
   */
  async getCheckoutData(propertyId: string, checkIn: Date, checkOut: Date, guestsCount: number) {
    const property = await this.prisma.property.findFirst({
      where: { id: propertyId, status: 'PUBLISHED', deletedAt: null },
    });
    if (!property) throw new NotFoundException('Propriété introuvable');
    if (guestsCount > property.maxGuests) {
      throw new BadRequestException(`Maximum ${property.maxGuests} voyageurs`);
    }

    const nights = this.calculateNights(checkIn, checkOut);
    if (nights < property.minNights) {
      throw new BadRequestException(`Minimum ${property.minNights} nuits`);
    }

    const nightlyPrice = Number(property.basePrice);
    const subtotal = nightlyPrice * nights;
    const cleaningFee = property.cleaningFee ? Number(property.cleaningFee) : 0;
    const serviceFee = Number((subtotal * 0.08).toFixed(2));
    const taxesAmount = Number(((subtotal + cleaningFee + serviceFee) * 0.10).toFixed(2));
    const total = subtotal + cleaningFee + serviceFee + taxesAmount;

    return {
      property: { id: property.id, title: property.title, slug: property.slug },
      nights,
      guestsCount,
      nightlyPrice,
      subtotal,
      cleaningFee,
      serviceFee,
      taxesAmount,
      total,
      currency: property.currency,
    };
  }

  /**
   * Crée une réservation depuis le checkout avec option de paiement
   */
  async createFromCheckout(userId: string, dto: CheckoutDto) {
    const property = await this.prisma.property.findFirst({
      where: { id: dto.propertyId, status: 'PUBLISHED', deletedAt: null },
    });
    if (!property) throw new NotFoundException('Propriété introuvable');
    if (property.ownerId === userId) {
      throw new BadRequestException('Vous ne pouvez pas réserver votre propre bien');
    }
    if (dto.guestsCount > property.maxGuests) {
      throw new BadRequestException(`Maximum ${property.maxGuests} voyageurs`);
    }

    const nights = this.calculateNights(dto.checkIn, dto.checkOut);
    if (nights < property.minNights) {
      throw new BadRequestException(`Minimum ${property.minNights} nuits`);
    }

    const availability = await this.checkAvailability(dto.propertyId, dto.checkIn, dto.checkOut);
    if (!availability.available) {
      throw new BadRequestException(availability.message);
    }

    const pricing = await this.getCheckoutData(dto.propertyId, dto.checkIn, dto.checkOut, dto.guestsCount);
    const bookingCode = `BK-${Date.now().toString(36).toUpperCase()}`;

    const booking = await this.prisma.booking.create({
      data: {
        propertyId: dto.propertyId,
        guestId: userId,
        status: 'PENDING',
        bookingCode,
        checkIn: dto.checkIn,
        checkOut: dto.checkOut,
        guestsCount: dto.guestsCount,
        nightsCount: pricing.nights,
        nightlyPrice: pricing.nightlyPrice,
        cleaningFee: pricing.cleaningFee,
        serviceFee: pricing.serviceFee,
        taxesAmount: pricing.taxesAmount,
        subtotal: pricing.subtotal,
        totalAmount: pricing.total,
        currency: pricing.currency,
        cancellationPolicy: property.cancellationPolicy,
        guestMessage: dto.message,
        paymentOption: dto.paymentOption,
      },
      include: {
        property: {
          include: { media: { where: { isCover: true }, take: 1 } },
        },
      },
    });

    if (dto.paymentOption === 'PAY_NOW') {
      await this.prisma.transaction.create({
        data: {
          bookingId: booking.id,
          type: dto.paymentMethod || 'BANK_CARD',
          status: 'PENDING',
          amount: pricing.total,
          currency: pricing.currency,
          phoneNumber: dto.phoneNumber,
        },
      });
      this.logger.log(`Transaction PENDING créée pour la réservation ${booking.id}`);
    }

    await this.cache.delPattern(`availability:${dto.propertyId}:*`);
    this.logger.log(`Réservation checkout créée: ${booking.id}`);

    return booking;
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
        transaction: true,
        modifications: { orderBy: { requestedAt: 'desc' } },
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

  /**
   * Vérifie la disponibilité d'une propriété pour des dates données
   * Retourne un objet { available, message } au lieu d'un booléen
   */
  async checkAvailability(
    propertyId: string, checkIn: Date, checkOut: Date, excludeBookingId?: string,
  ): Promise<{ available: boolean; message: string }> {
    try {
      const excludeClause = excludeBookingId
        ? `AND id != '${excludeBookingId}'::uuid`
        : '';

      const result: any = await this.prisma.$queryRawUnsafe(`
        SELECT EXISTS (
          SELECT 1 FROM bookings
          WHERE property_id = $1::uuid
            AND status IN ('PENDING', 'CONFIRMED')
            AND deleted_at IS NULL
            AND check_in < $3::date
            AND check_out > $2::date
            ${excludeClause}
        ) AS has_conflict
      `, propertyId, checkIn, checkOut);

      if (result[0]?.has_conflict) {
        return { available: false, message: 'Ces dates ne sont pas disponibles. Le logement est déjà réservé pour cette période.' };
      }
      return { available: true, message: 'Disponible' };
    } catch {
      return { available: true, message: 'Disponible' };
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
