import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { SendMessageDto } from './dto/send-message.dto';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getOrCreateConversation(propertyId: string, guestId: string, hostId: string) {
    const existing = await this.prisma.conversation.findFirst({
      where: { propertyId, ownerId: hostId, participantId: guestId, deletedAt: null },
    });
    if (existing) return existing;

    return this.prisma.conversation.create({
      data: { propertyId, ownerId: hostId, participantId: guestId },
    });
  }

  async sendMessage(senderId: string, dto: SendMessageDto) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: dto.conversationId },
    });
    if (!conversation) throw new NotFoundException('Conversation introuvable');

    const isParticipant = conversation.ownerId === senderId || conversation.participantId === senderId;
    if (!isParticipant) throw new ForbiddenException('Vous ne participez pas à cette conversation');

    const message = await this.prisma.message.create({
      data: {
        conversationId: dto.conversationId,
        senderId,
        content: dto.content,
        messageType: dto.messageType || 'text',
      },
      include: { sender: { select: { id: true, profile: { select: { firstName: true, avatarUrl: true } } } } },
    });

    const isOwner = conversation.ownerId === senderId;
    await this.prisma.conversation.update({
      where: { id: dto.conversationId },
      data: {
        lastMessageAt: new Date(),
        lastMessageContent: dto.content,
        lastMessageSenderId: senderId,
        ...(isOwner ? { participantUnreadCount: { increment: 1 } } : { ownerUnreadCount: { increment: 1 } }),
      },
    });

    return message;
  }

  async getConversations(userId: string, cursor?: string, limit = 20) {
    const take = Number(limit) + 1;
    const conversations = await this.prisma.conversation.findMany({
      where: { OR: [{ ownerId: userId }, { participantId: userId }], deletedAt: null },
      include: {
        property: { select: { id: true, title: true, slug: true, media: { where: { isCover: true }, take: 1 } } },
        owner: { select: { id: true, profile: { select: { firstName: true, avatarUrl: true } } } },
        participant: { select: { id: true, profile: { select: { firstName: true, avatarUrl: true } } } },
        _count: { select: { messages: true } },
      },
      orderBy: { lastMessageAt: 'desc' },
      take,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const n = Number(limit);
    const hasMore = conversations.length > n;
    const items = hasMore ? conversations.slice(0, n) : conversations;

    return {
      data: items.map((c: any) => ({
        ...c,
        unreadCount: c.ownerId === userId ? c.ownerUnreadCount : c.participantUnreadCount,
      })),
      meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore },
    };
  }

  async getMessages(conversationId: string, userId: string, cursor?: string, limit = 50) {
    const conversation = await this.prisma.conversation.findUnique({ where: { id: conversationId } });
    if (!conversation) throw new NotFoundException('Conversation introuvable');
    if (conversation.ownerId !== userId && conversation.participantId !== userId) {
      throw new ForbiddenException('Non autorisé');
    }

    const take = Number(limit) + 1;
    const messages = await this.prisma.message.findMany({
      where: { conversationId, deletedAt: null },
      include: { sender: { select: { id: true, profile: { select: { firstName: true, avatarUrl: true } } } } },
      orderBy: { createdAt: 'desc' },
      take,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const n = Number(limit);
    const hasMore = messages.length > n;
    const items = hasMore ? messages.slice(0, n) : messages;

    // Mark as read
    const isOwner = conversation.ownerId === userId;
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { ...(isOwner ? { ownerUnreadCount: 0 } : { participantUnreadCount: 0 }) },
    });
    await this.prisma.message.updateMany({
      where: { conversationId, senderId: { not: userId }, readAt: null },
      data: { readAt: new Date() },
    });

    return { data: items.reverse(), meta: { cursor: items.length > 0 ? items[0].id : null, hasMore } };
  }

  async markAsRead(conversationId: string, userId: string) {
    const conversation = await this.prisma.conversation.findUnique({ where: { id: conversationId } });
    if (!conversation) throw new NotFoundException('Conversation introuvable');

    const isOwner = conversation.ownerId === userId;
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { ...(isOwner ? { ownerUnreadCount: 0 } : { participantUnreadCount: 0 }) },
    });
    await this.prisma.message.updateMany({
      where: { conversationId, senderId: { not: userId }, readAt: null },
      data: { readAt: new Date() },
    });
  }
}
