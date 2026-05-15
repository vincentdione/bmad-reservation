export interface Conversation {
  id: string;
  propertyId: string | null;
  bookingId: string | null;
  ownerId: string;
  participantId: string;
  lastMessageAt: string | null;
  lastMessageContent: string | null;
  lastMessageSenderId: string | null;
  ownerUnreadCount: number;
  participantUnreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  messageType: string;
  readAt: string | null;
  deliveredAt: string | null;
  isEdited: boolean;
  editedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SendMessageDto {
  content: string;
  messageType?: string;
}
