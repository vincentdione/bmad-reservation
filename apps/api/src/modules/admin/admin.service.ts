import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─── Users ───────────────────────────────────────────
  async listUsers(cursor?: string, limit = 20, role?: string) {
    const where: any = { deletedAt: null };
    if (role) where.role = role;

    const users = await this.prisma.user.findMany({
      where,
      include: { profile: true },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = users.length > limit;
    const items = hasMore ? users.slice(0, limit) : users;
    return { data: items, meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore } };
  }

  async getUserDetails(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        ownedProperties: { where: { deletedAt: null } },
        bookingsAsGuest: { take: 10, orderBy: { createdAt: 'desc' } },
        identities: true,
      },
    });
  }

  async updateUserRole(userId: string, role: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { role: role as any },
    });
  }

  async deleteUser(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() },
    });
  }

  // ─── Properties ──────────────────────────────────────
  async listProperties(status?: string, cursor?: string, limit = 20) {
    const where: any = { deletedAt: null };
    if (status) where.status = status;

    const properties = await this.prisma.property.findMany({
      where,
      include: { owner: { select: { email: true, profile: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = properties.length > limit;
    const items = hasMore ? properties.slice(0, limit) : properties;
    return { data: items, meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore } };
  }

  async moderateProperty(propertyId: string, status: string, reason?: string) {
    return this.prisma.property.update({
      where: { id: propertyId },
      data: {
        status: status as any,
        ...(status === 'REJECTED' || status === 'SUSPENDED' ? {} : {}),
      },
    });
  }

  async deleteProperty(propertyId: string) {
    return this.prisma.property.update({
      where: { id: propertyId },
      data: { deletedAt: new Date() },
    });
  }

  // ─── Disputes ─────────────────────────────────────────
  async listDisputes(status?: string, cursor?: string, limit = 20) {
    const where: any = { deletedAt: null };
    if (status) where.status = status;

    const disputes = await this.prisma.dispute.findMany({
      where,
      include: { booking: { include: { property: true, guest: { select: { profile: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = disputes.length > limit;
    const items = hasMore ? disputes.slice(0, limit) : disputes;
    return { data: items, meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore } };
  }

  async resolveDispute(disputeId: string, moderatorId: string, data: {
    status: string;
    resolution: string;
    outcome?: string;
    refundAmount?: number;
  }) {
    return this.prisma.dispute.update({
      where: { id: disputeId },
      data: {
        status: data.status as any,
        resolvedBy: moderatorId,
        resolvedAt: new Date(),
        resolution: data.resolution,
        outcome: data.outcome,
        refundAmount: data.refundAmount,
      },
    });
  }

  // ─── Reports ─────────────────────────────────────────
  async listReports(status?: string, cursor?: string, limit = 20) {
    const where: any = {};
    if (status) where.status = status;

    const reports = await this.prisma.report.findMany({
      where,
      include: {
        reporter: { select: { email: true, profile: true } },
        targetUser: { select: { email: true, profile: true } },
        targetProperty: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = reports.length > limit;
    const items = hasMore ? reports.slice(0, limit) : reports;
    return { data: items, meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore } };
  }

  async resolveReport(reportId: string, moderatorId: string, resolution: string, actionTaken?: string) {
    return this.prisma.report.update({
      where: { id: reportId },
      data: {
        status: 'RESOLVED',
        reviewedBy: moderatorId,
        reviewedAt: new Date(),
        resolution,
        actionTaken,
      },
    });
  }

  // ─── Audit Log ───────────────────────────────────────
  async getAuditLogs(cursor?: string, limit = 50) {
    const logs = await this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = logs.length > limit;
    const items = hasMore ? logs.slice(0, limit) : logs;
    return { data: items, meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore } };
  }

  // ─── Stats ───────────────────────────────────────────
  async getStats() {
    const [users, properties, bookings, reviews, revenue] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.property.count({ where: { deletedAt: null } }),
      this.prisma.booking.count({ where: { deletedAt: null } }),
      this.prisma.review.count({ where: { deletedAt: null } }),
      this.prisma.payment.aggregate({
        where: { status: 'CAPTURED' },
        _sum: { amount: true },
      }),
    ]);

    return {
      users,
      properties,
      bookings,
      reviews,
      revenue: revenue._sum.amount || 0,
    };
  }
}
