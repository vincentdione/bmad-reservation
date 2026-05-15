import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class WishlistsService {
  private readonly logger = new Logger(WishlistsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, name: string, isPublic = false) {
    return this.prisma.wishlist.create({
      data: { userId, name, isPublic },
    });
  }

  async findByUser(userId: string) {
    return this.prisma.wishlist.findMany({
      where: { userId, deletedAt: null },
      include: {
        _count: { select: { items: true } },
        items: { select: { propertyId: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(wishlistId: string, userId: string) {
    const wishlist = await this.prisma.wishlist.findFirst({
      where: { id: wishlistId, userId, deletedAt: null },
      include: {
        items: {
          where: { property: { deletedAt: null } },
          include: {
            property: {
              select: { id: true, title: true, slug: true, city: true, country: true, basePrice: true, currency: true, ratingAvg: true, reviewCount: true, media: { where: { isCover: true }, take: 1 } },
            },
          },
          orderBy: { addedAt: 'desc' },
        },
      },
    });
    if (!wishlist) throw new NotFoundException('Liste introuvable');
    return wishlist;
  }

  async update(wishlistId: string, userId: string, data: { name?: string; isPublic?: boolean }) {
    const wishlist = await this.prisma.wishlist.findFirst({
      where: { id: wishlistId, userId, deletedAt: null },
    });
    if (!wishlist) throw new NotFoundException('Liste introuvable');

    return this.prisma.wishlist.update({
      where: { id: wishlistId },
      data,
    });
  }

  async delete(wishlistId: string, userId: string) {
    const wishlist = await this.prisma.wishlist.findFirst({
      where: { id: wishlistId, userId, deletedAt: null },
    });
    if (!wishlist) throw new NotFoundException('Liste introuvable');

    return this.prisma.wishlist.update({
      where: { id: wishlistId },
      data: { deletedAt: new Date() },
    });
  }

  async addItem(wishlistId: string, userId: string, propertyId: string) {
    const wishlist = await this.prisma.wishlist.findFirst({
      where: { id: wishlistId, userId, deletedAt: null },
    });
    if (!wishlist) throw new NotFoundException('Liste introuvable');

    const property = await this.prisma.property.findFirst({
      where: { id: propertyId, deletedAt: null },
    });
    if (!property) throw new NotFoundException('Propriété introuvable');

    const existing = await this.prisma.wishlistItem.findUnique({
      where: { wishlistId_propertyId: { wishlistId, propertyId } },
    });
    if (existing) return existing;

    const item = await this.prisma.wishlistItem.create({
      data: { wishlistId, propertyId },
    });

    await this.prisma.property.update({
      where: { id: propertyId },
      data: { wishlistCount: { increment: 1 } },
    });

    return item;
  }

  async removeItem(wishlistId: string, userId: string, propertyId: string) {
    const wishlist = await this.prisma.wishlist.findFirst({
      where: { id: wishlistId, userId, deletedAt: null },
    });
    if (!wishlist) throw new NotFoundException('Liste introuvable');

    const item = await this.prisma.wishlistItem.findUnique({
      where: { wishlistId_propertyId: { wishlistId, propertyId } },
    });
    if (!item) throw new NotFoundException('Élément introuvable');

    await this.prisma.wishlistItem.delete({
      where: { wishlistId_propertyId: { wishlistId, propertyId } },
    });

    await this.prisma.property.update({
      where: { id: propertyId },
      data: { wishlistCount: { decrement: 1 } },
    });

    return { success: true };
  }
}
