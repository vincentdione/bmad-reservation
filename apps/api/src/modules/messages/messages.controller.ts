import {
  Controller, Get, Post, Body, Param, Query,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import { sendMessageSchema, SendMessageDto } from './dto/send-message.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { CurrentUser } from '../../core/decorators/current-user.decorator';

@Controller({ path: 'messages', version: '1' })
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get('conversations')
  async getConversations(
    @CurrentUser('sub') userId: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.messagesService.getConversations(userId, cursor, limit ? Number(limit) : undefined);
  }

  @Get('conversations/:id')
  async getMessages(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.messagesService.getMessages(id, userId, cursor, limit ? Number(limit) : undefined);
  }

  @Post('conversations/:id/read')
  async markAsRead(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.messagesService.markAsRead(id, userId);
  }

  @Post('send')
  async sendMessage(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(sendMessageSchema)) dto: SendMessageDto,
  ) {
    return this.messagesService.sendMessage(userId, dto);
  }

  @Post('conversations')
  async createConversation(
    @CurrentUser('sub') userId: string,
    @Body() body: { propertyId: string; hostId: string },
  ) {
    return this.messagesService.getOrCreateConversation(body.propertyId, userId, body.hostId);
  }
}
