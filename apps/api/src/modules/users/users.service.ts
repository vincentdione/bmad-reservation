import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { CacheService } from '../../core/redis/cache.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async findById(id: string) {
    const user = await this.cache.getOrSet(
      `user:${id}`,
      () =>
        this.prisma.user.findUnique({
          where: { id, deletedAt: null },
          include: { profile: true },
        }),
      300,
    );
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    const { passwordHash, ...rest } = user as any;
    return rest;
  }

  async findPublicProfile(id: string) {
    return this.prisma.user.findUnique({
      where: { id, deletedAt: null },
      select: {
        id: true,
        role: true,
        isSuperhost: true,
        profile: {
          select: {
            firstName: true,
            lastName: true,
            displayName: true,
            avatarUrl: true,
            bio: true,
            city: true,
            country: true,
            hostedSince: true,
            responseRate: true,
            responseTimeMinutes: true,
            totalReviews: true,
            averageRating: true,
          },
        },
      },
    });
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { profile: { update: dto } },
      include: { profile: true },
    });
    await this.cache.del(`user:${userId}`);
    const { passwordHash, ...rest } = user;
    return rest;
  }

  async getHostProperties(hostId: string) {
    return this.prisma.property.findMany({
      where: { ownerId: hostId, deletedAt: null },
      include: {
        media: { where: { isCover: true }, take: 1 },
        _count: { select: { bookings: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
