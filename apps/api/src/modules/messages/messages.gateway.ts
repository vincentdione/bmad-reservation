import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '../../core/config/config.service';
import { MessagesService } from './messages.service';

@WebSocketGateway({
  namespace: '/ws',
  cors: { origin: '*', credentials: true },
})
export class MessagesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(MessagesGateway.name);
  private readonly userSockets = new Map<string, Set<string>>();

  constructor(
    private readonly messagesService: MessagesService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token || client.handshake.query.token;
      if (!token) { client.disconnect(); return; }

      const payload = this.jwtService.verify(token as string, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      });

      (client as any).user = payload;

      if (!this.userSockets.has(payload.sub)) {
        this.userSockets.set(payload.sub, new Set());
      }
      this.userSockets.get(payload.sub)!.add(client.id);
      client.join(`user:${payload.sub}`);

      this.logger.log(`WS connecté: ${payload.sub}`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const user = (client as any).user;
    if (user) {
      this.userSockets.get(user.sub)?.delete(client.id);
      if (this.userSockets.get(user.sub)?.size === 0) {
        this.userSockets.delete(user.sub);
      }
    }
  }

  @SubscribeMessage('send:message')
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; content: string; messageType?: string },
  ) {
    const user = (client as any).user;
    if (!user) return;

    const message = await this.messagesService.sendMessage(user.sub, {
      conversationId: data.conversationId,
      content: data.content,
      messageType: data.messageType as any || 'text',
    });

    const conversation = await this.messagesService['prisma'].conversation.findUnique({
      where: { id: data.conversationId },
    });

    if (conversation) {
      this.server.to(`user:${conversation.ownerId}`).emit('new:message', message);
      this.server.to(`user:${conversation.participantId}`).emit('new:message', message);
    }
  }

  @SubscribeMessage('conversation:join')
  handleJoinConversation(@ConnectedSocket() client: Socket, @MessageBody() conversationId: string) {
    client.join(`conversation:${conversationId}`);
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; isTyping: boolean },
  ) {
    const user = (client as any).user;
    if (!user) return;

    client.to(`conversation:${data.conversationId}`).emit('typing', {
      userId: user.sub,
      conversationId: data.conversationId,
      isTyping: data.isTyping,
    });
  }

  @SubscribeMessage('mark:read')
  async handleMarkRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const user = (client as any).user;
    if (!user) return;

    await this.messagesService.markAsRead(data.conversationId, user.sub);

    this.server.to(`conversation:${data.conversationId}`).emit('mark:read', {
      userId: user.sub,
      conversationId: data.conversationId,
      readAt: new Date(),
    });
  }
}
