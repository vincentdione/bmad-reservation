import { z } from 'zod';

export const sendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  content: z.string().min(1, 'Message vide').max(5000),
  messageType: z.enum(['text', 'image']).default('text'),
});

export type SendMessageDto = z.infer<typeof sendMessageSchema>;
