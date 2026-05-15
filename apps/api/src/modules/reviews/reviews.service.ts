import {
  Injectable, NotFoundException, BadRequestException, ForbiddenException, Logger,
} from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(authorId: string, dto: CreateReviewDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: { property: true, review: true },
    });
    if (!booking) throw new NotFoundException('Réservation introuvable');
    if (booking.guestId !== authorId) throw new ForbiddenException('Seul le voyageur peut laisser un avis');
    if (booking.status !== 'COMPLETED') throw new BadRequestException('Le séjour doit être terminé');
    if (booking.review) throw new BadRequestException('Avis déjà laissé');

    const daysSinceCheckout = Math.ceil((Date.now() - booking.checkOut.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSinceCheckout > 14) throw new BadRequestException('Délai de 14 jours dépassé');

    const review = await this.prisma.review.create({
      data: {
        bookingId: dto.bookingId,
        authorId,
        targetId: booking.property.ownerId,
        propertyId: booking.propertyId,
        reviewType: 'guest_to_property',
        status: 'PUBLISHED',
        accuracy: dto.accuracy,
        communication: dto.communication,
        cleanliness: dto.cleanliness,
        location: dto.location,
        checkIn: dto.checkIn,
        value: dto.value,
        overallRating: dto.overallRating,
        title: dto.title,
        comment: dto.comment,
        publishedAt: new Date(),
        isPublished: true,
      },
    });

    await this.updatePropertyRating(booking.propertyId);
    return review;
  }

  async reply(reviewId: string, hostId: string, reply: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      include: { property: true },
    });
    if (!review) throw new NotFoundException('Avis introuvable');
    if (!review.property) throw new NotFoundException('Propriété introuvable');
    if (review.property.ownerId !== hostId) throw new ForbiddenException('Non autorisé');
    if (review.hostReply) throw new BadRequestException('Réponse déjà existante');

    return this.prisma.review.update({
      where: { id: reviewId },
      data: { hostReply: reply, hostRepliedAt: new Date() },
    });
  }

  async findByProperty(propertyId: string, cursor?: string, limit = 10) {
    const take = Number(limit) + 1;
    const reviews = await this.prisma.review.findMany({
      where: { propertyId, status: 'PUBLISHED', deletedAt: null },
      include: {
        author: { select: { profile: { select: { firstName: true, avatarUrl: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const n = Number(limit);
    const hasMore = reviews.length > n;
    const items = hasMore ? reviews.slice(0, n) : reviews;
    return { data: items, meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore } };
  }

  async findByUser(targetId: string) {
    return this.prisma.review.findMany({
      where: { targetId, status: 'PUBLISHED', deletedAt: null },
      include: {
        author: { select: { profile: { select: { firstName: true, avatarUrl: true } } } },
        property: { select: { id: true, title: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async updatePropertyRating(propertyId: string) {
    const result = await this.prisma.review.aggregate({
      where: { propertyId, status: 'PUBLISHED', deletedAt: null },
      _avg: { overallRating: true },
      _count: true,
    });

    await this.prisma.property.update({
      where: { id: propertyId },
      data: { ratingAvg: result._avg.overallRating, reviewCount: result._count },
    });

    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { ownerId: true },
    });
    if (property) {
      const hostAvg = await this.prisma.review.aggregate({
        where: { targetId: property.ownerId, status: 'PUBLISHED', deletedAt: null },
        _avg: { overallRating: true },
        _count: true,
      });
      await this.prisma.profile.update({
        where: { userId: property.ownerId },
        data: { averageRating: hostAvg._avg.overallRating, totalReviews: hostAvg._count },
      });
    }
  }
}
