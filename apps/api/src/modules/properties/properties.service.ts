import {
  Injectable, NotFoundException, ForbiddenException, BadRequestException, Logger,
} from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { CacheService } from '../../core/redis/cache.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { SearchPropertyDto } from './dto/search-property.dto';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

@Injectable()
export class PropertiesService {
  private readonly logger = new Logger(PropertiesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async create(ownerId: string, dto: CreatePropertyDto) {
    const slug = await this.generateUniqueSlug(dto.title);

    const property = await this.prisma.property.create({
      data: {
        owner: { connect: { id: ownerId } },
        slug,
        title: dto.title,
        description: dto.description,
        propertyType: dto.propertyType,
        roomType: dto.roomType,
        maxGuests: dto.maxGuests,
        bedrooms: dto.bedrooms,
        beds: dto.beds,
        bathrooms: dto.bathrooms,
        address: dto.address,
        city: dto.city,
        country: dto.country,
        lat: dto.lat,
        lng: dto.lng,
        basePrice: dto.basePrice,
        cleaningFee: dto.cleaningFee || undefined,
        securityDeposit: dto.securityDeposit || undefined,
        cancellationPolicy: dto.cancellationPolicy,
        instantBook: dto.instantBook,
        checkInTime: dto.checkInTime,
        checkOutTime: dto.checkOutTime,
        amenities: dto.amenityIds
          ? { create: dto.amenityIds.map((id) => ({ amenityId: id })) }
          : undefined,
      },
      include: {
        amenities: { include: { amenity: true } },
        media: { orderBy: { sortOrder: 'asc' } },
      },
    });

    await this.prisma.profile.update({
      where: { userId: ownerId },
      data: { totalProperties: { increment: 1 } },
    });

    this.logger.log(`Propriété créée: ${slug}`);
    return property;
  }

  async findById(id: string) {
    const property = await this.cache.getOrSet(
      `property:${id}`,
      () =>
        this.prisma.property.findFirst({
          where: { id, deletedAt: null },
          include: {
            media: { orderBy: { sortOrder: 'asc' } },
            amenities: { include: { amenity: true } },
            owner: {
              select: {
                id: true,
                role: true,
                profile: {
                  select: {
                    displayName: true,
                    avatarUrl: true,
                    isSuperhost: true,
                    responseRate: true,
                    responseTimeMinutes: true,
                  },
                },
              },
            },
            _count: { select: { reviews: true, bookings: true } },
          },
        }),
      300,
    );
    if (!property) throw new NotFoundException('Propriété introuvable');
    return property;
  }

  async findBySlug(slug: string) {
    const property = await this.prisma.property.findUnique({
      where: { slug, deletedAt: null },
      include: {
        media: { orderBy: { sortOrder: 'asc' } },
        amenities: { include: { amenity: true } },
        owner: {
          select: {
            id: true,
            email: true,
            role: true,
            profile: {
              select: {
                displayName: true,
                avatarUrl: true,
                bio: true,
                isSuperhost: true,
                hostedSince: true,
                responseRate: true,
                responseTimeMinutes: true,
                totalReviews: true,
                averageRating: true,
              },
            },
          },
        },
        reviews: {
          where: { status: 'PUBLISHED' },
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            author: { select: { profile: { select: { firstName: true, avatarUrl: true } } } },
          },
        },
        _count: { select: { reviews: true, bookings: true } },
      },
    });
    if (!property) throw new NotFoundException('Annonce introuvable');
    return property;
  }

  async findByOwner(ownerId: string) {
    return this.prisma.property.findMany({
      where: { ownerId, deletedAt: null },
      include: {
        media: { where: { isCover: true }, take: 1 },
        _count: { select: { bookings: true, reviews: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(propertyId: string, userId: string, dto: UpdatePropertyDto) {
    await this.verifyOwnership(propertyId, userId);

    const property = await this.prisma.property.update({
      where: { id: propertyId },
      data: {
        ...dto,
        amenities: dto.amenityIds
          ? {
              deleteMany: {},
              create: dto.amenityIds.map((id) => ({ amenityId: id })),
            }
          : undefined,
      },
      include: {
        amenities: { include: { amenity: true } },
        media: { orderBy: { sortOrder: 'asc' } },
      },
    });

    await this.cache.del(`property:${propertyId}`);
    return property;
  }

  async publish(propertyId: string, userId: string) {
    await this.verifyOwnership(propertyId, userId);
    await this.verifyPublishable(propertyId);

    const property = await this.prisma.property.update({
      where: { id: propertyId },
      data: { status: 'PUBLISHED', publishedAt: new Date() },
    });

    await this.cache.del(`property:${propertyId}`);
    return property;
  }

  async unpublish(propertyId: string, userId: string) {
    await this.verifyOwnership(propertyId, userId);
    const property = await this.prisma.property.update({
      where: { id: propertyId },
      data: { status: 'UNPUBLISHED' },
    });
    await this.cache.del(`property:${propertyId}`);
    return property;
  }

  async softDelete(propertyId: string, userId: string) {
    await this.verifyOwnership(propertyId, userId);
    await this.prisma.property.update({
      where: { id: propertyId },
      data: { deletedAt: new Date(), status: 'UNPUBLISHED' },
    });
    await this.prisma.profile.update({
      where: { userId },
      data: { totalProperties: { decrement: 1 } },
    });
    await this.cache.del(`property:${propertyId}`);
  }

  async search(dto: SearchPropertyDto) {
    const where: any = { status: 'PUBLISHED', deletedAt: null };

    if (dto.city) where.city = { contains: dto.city, mode: 'insensitive' };
    if (dto.guests) where.maxGuests = { gte: dto.guests };
    if (dto.propertyType) where.propertyType = dto.propertyType;
    if (dto.instantBook !== undefined) where.instantBook = dto.instantBook;

    if (dto.minPrice || dto.maxPrice) {
      where.basePrice = {};
      if (dto.minPrice) where.basePrice.gte = dto.minPrice;
      if (dto.maxPrice) where.basePrice.lte = dto.maxPrice;
    }

    if (dto.amenities) {
      const amenityIds = Array.isArray(dto.amenities)
        ? dto.amenities
        : dto.amenities.split(',');
      where.amenities = { some: { amenityId: { in: amenityIds } } };
    }

    if (dto.checkIn && dto.checkOut) {
      where.NOT = {
        bookings: {
          some: {
            status: { in: ['CONFIRMED', 'PENDING'] },
            deletedAt: null,
            AND: [
              { checkIn: { lt: dto.checkOut } },
              { checkOut: { gt: dto.checkIn } },
            ],
          },
        },
      };
    }

    const orderBy: any = (() => {
      switch (dto.sort) {
        case 'price_asc': return { basePrice: 'asc' as const };
        case 'price_desc': return { basePrice: 'desc' as const };
        case 'rating': return { ratingAvg: 'desc' as const };
        case 'newest': return { createdAt: 'desc' as const };
        default: return { bookingCount: 'desc' as const };
      }
    })();

    const [properties, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        include: {
          media: { where: { isCover: true }, take: 1 },
          _count: { select: { reviews: true } },
        },
        orderBy,
        take: dto.limit + 1,
        ...(dto.cursor ? { cursor: { id: dto.cursor }, skip: 1 } : {}),
      }),
      this.prisma.property.count({ where }),
    ]);

    const hasMore = properties.length > dto.limit;
    const items = hasMore ? properties.slice(0, dto.limit) : properties;

    return {
      data: items,
      meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore, total },
    };
  }

  async getAvailability(propertyId: string, startDate?: string, endDate?: string) {
    const where: any = { propertyId };
    if (startDate && endDate) {
      where.date = { gte: new Date(startDate), lte: new Date(endDate) };
    }
    return this.prisma.availability.findMany({
      where,
      orderBy: { date: 'asc' },
    });
  }

  async updateAvailability(
    propertyId: string,
    userId: string,
    dates: { date: string; isAvailable: boolean; price?: number }[],
  ) {
    await this.verifyOwnership(propertyId, userId);

    const operations = dates.map((d) =>
      this.prisma.availability.upsert({
        where: { propertyId_date: { propertyId, date: new Date(d.date) } },
        update: { isAvailable: d.isAvailable, price: d.price },
        create: { propertyId, date: new Date(d.date), isAvailable: d.isAvailable, price: d.price },
      }),
    );
    return this.prisma.$transaction(operations);
  }

  private async verifyOwnership(propertyId: string, userId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { ownerId: true },
    });
    if (!property) throw new NotFoundException('Propriété introuvable');
    if (property.ownerId !== userId) {
      throw new ForbiddenException("Vous n'êtes pas le propriétaire");
    }
  }

  private async verifyPublishable(propertyId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      include: { media: true, amenities: true },
    });
    if (!property) throw new NotFoundException('Propriété introuvable');

    const errors: string[] = [];
    if (!property.title) errors.push('Titre requis');
    if (!property.description) errors.push('Description requise');
    if (property.media.length === 0) errors.push('Au moins une photo requise');
    if (property.basePrice.isZero()) errors.push('Prix requis');

    if (errors.length > 0) {
      throw new BadRequestException({
        code: 'INCOMPLETE_PROPERTY',
        message: 'Annonce incomplète',
        details: errors,
      });
    }
  }

  private async generateUniqueSlug(title: string): Promise<string> {
    const base = slugify(title);
    let slug = base;
    let counter = 0;
    while (await this.prisma.property.findUnique({ where: { slug } })) {
      counter++;
      slug = `${base}-${counter}`;
    }
    return slug;
  }
}
