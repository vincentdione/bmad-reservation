'use client';

import { useState, useRef, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useConversationMessages, useSendMessage, useCurrentUser } from '@/lib/query';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { Avatar } from '@/components/ui/Avatar';
import { ChevronLeftIcon } from '@/components/ui/Icons';
import { useToast } from '@/providers/toast-provider';

function formatMessageTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateSeparator(dateStr: string): string {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Aujourd'hui";
  if (date.toDateString() === yesterday.toDateString()) return 'Hier';
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });
}

function shouldShowDateSeparator(messages: any[], index: number): boolean {
  if (index === 0) return true;
  const curr = new Date(messages[index].createdAt).toDateString();
  const prev = new Date(messages[index - 1].createdAt).toDateString();
  return curr !== prev;
}

export default function ConversationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const conversationId = params.conversationId as string;
  const { addToast } = useToast();
  const qc = useQueryClient();

  const { data: conversation, isLoading, isError } = useConversationMessages(conversationId);
  const { data: currentUser } = useCurrentUser();
  const sendMessage = useSendMessage();

  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const messages = conversation?.messages || conversation || [];

  const otherParticipant = conversation?.participant || conversation?.otherUser || null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    const content = newMessage.trim();
    if (!content || sendMessage.isPending) return;
    sendMessage.mutate(
      { conversationId, content },
      {
        onSuccess: () => {
          setNewMessage('');
          qc.invalidateQueries({ queryKey: ['messages', conversationId] });
          qc.invalidateQueries({ queryKey: ['conversations'] });
        },
        onError: () => {
          addToast({ type: 'error', title: 'Erreur', message: "Impossible d'envoyer le message" });
        },
      },
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewMessage(e.target.value);
    setIsTyping(true);
    setTimeout(() => setIsTyping(false), 1500);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError || !conversation) {
    return (
      <Card className="p-12 text-center">
        <h2 className="text-lg font-semibold text-surface-900 mb-1">Conversation introuvable</h2>
        <p className="text-surface-500 mb-4">Cette conversation n&apos;existe pas ou a été supprimée.</p>
        <Button variant="outline" onClick={() => router.push('/dashboard/messages')}>
          Retour aux messages
        </Button>
      </Card>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)]">
      <div className="flex items-center gap-3 p-4 border-b border-surface-200 bg-white rounded-t-2xl">
        <button
          onClick={() => router.push('/dashboard/messages')}
          className="flex items-center justify-center h-9 w-9 rounded-lg hover:bg-surface-100 transition-colors"
        >
          <ChevronLeftIcon className="h-5 w-5 text-surface-600" />
        </button>
        <Avatar
          src={otherParticipant?.profile?.avatarUrl || otherParticipant?.avatarUrl}
          alt={otherParticipant?.profile?.firstName || otherParticipant?.firstName || 'Utilisateur'}
          size="md"
        />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-surface-900 truncate">
            {otherParticipant?.profile?.firstName || otherParticipant?.firstName || 'Utilisateur'}
          </p>
          <p className="text-xs text-surface-500">
            {otherParticipant?.profile?.city || ''}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {Array.isArray(messages) && messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-100 mb-4">
              <svg className="h-8 w-8 text-surface-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
              </svg>
            </div>
            <p className="text-surface-500">Aucun message dans cette conversation</p>
            <p className="text-surface-400 text-sm mt-1">Envoyez le premier message !</p>
          </div>
        ) : (
          Array.isArray(messages) && messages.map((msg: any, idx: number) => {
            const isMine = msg.senderId === currentUser?.id;
            return (
              <div key={msg.id}>
                {shouldShowDateSeparator(messages, idx) && (
                  <div className="flex justify-center my-6">
                    <span className="text-xs text-surface-400 bg-surface-100 px-3 py-1 rounded-full">
                      {formatDateSeparator(msg.createdAt)}
                    </span>
                  </div>
                )}
                <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                      isMine
                        ? 'bg-brand-500 text-white rounded-br-md'
                        : 'bg-surface-100 text-surface-900 rounded-bl-md'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    <div className={`flex items-center gap-1 mt-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <span className={`text-[10px] ${isMine ? 'text-white/70' : 'text-surface-400'}`}>
                        {formatMessageTime(msg.createdAt)}
                      </span>
                      {isMine && (
                        <span className="text-[10px] text-white/70">
                          {msg.readAt ? '✓✓' : '✓'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-surface-100 rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex gap-1">
                <span className="h-2 w-2 rounded-full bg-surface-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="h-2 w-2 rounded-full bg-surface-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="h-2 w-2 rounded-full bg-surface-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-surface-200 bg-white p-4 rounded-b-2xl">
        <div className="flex items-end gap-3">
          <textarea
            value={newMessage}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Écrivez votre message..."
            rows={1}
            className="flex-1 rounded-xl border border-surface-300 bg-surface-50 px-4 py-3 text-surface-900 placeholder:text-surface-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-400/20 resize-none text-sm"
          />
          <Button
            onClick={handleSend}
            disabled={!newMessage.trim() || sendMessage.isPending}
            size="md"
            className="shrink-0"
          >
            {sendMessage.isPending ? (
              <Spinner size="sm" className="text-white" />
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
