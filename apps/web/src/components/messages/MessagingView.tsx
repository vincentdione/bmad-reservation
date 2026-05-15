'use client';

import { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/stores/auth';
import { useConversations, useSendMessage } from '@/lib/query';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { MessageIcon } from '@/components/ui/Icons';
import { cn } from '@/lib/utils/cn';

export function MessagingView() {
  const { user } = useAuthStore();
  const { data: conversations, isLoading } = useConversations();
  const sendMessage = useSendMessage();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const selectedConv = conversations?.find((c) => c.id === selectedId);
  const otherName = selectedConv
    ? (selectedConv.ownerId === user?.id
        ? selectedConv.participantId
        : selectedConv.ownerId)
    : '';
  // Real messages would come from useConversation hook with pagination

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedConv?.lastMessageContent]);

  const handleSend = async () => {
    if (!content.trim() || !selectedId) return;
    await sendMessage.mutateAsync({ conversationId: selectedId, content });
    setContent('');
  };

  if (isLoading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  if (!conversations || conversations.length === 0) {
    return (
      <Card className="p-12 text-center">
        <MessageIcon className="h-12 w-12 text-surface-300 mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-surface-900 mb-1">Aucun message</h2>
        <p className="text-surface-500">Vous n&apos;avez pas encore de conversation.</p>
      </Card>
    );
  }

  return (
    <div className="flex h-[70vh] bg-white rounded-2xl border border-surface-200 overflow-hidden">
      <div className="w-72 sm:w-80 border-r border-surface-200 flex flex-col">
        <div className="p-4 border-b border-surface-200">
          <h2 className="font-semibold text-surface-900">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => setSelectedId(conv.id)}
              className={cn(
                'w-full text-left px-4 py-3 hover:bg-surface-50 transition-colors border-b border-surface-100',
                selectedId === conv.id && 'bg-brand-50',
              )}
            >
              <p className="text-sm font-medium text-surface-900 truncate">
                Conversation
              </p>
              <p className="text-xs text-surface-500 mt-0.5 truncate">
                {conv.lastMessageContent || 'Nouvelle conversation'}
              </p>
              <div className="flex items-center gap-2 mt-1">
                {conv.ownerUnreadCount > 0 && (
                  <span className="text-xs bg-brand-500 text-white px-1.5 py-0.5 rounded-full">
                    {conv.ownerUnreadCount}
                  </span>
                )}
                {conv.lastMessageAt && (
                  <span className="text-[10px] text-surface-400">
                    {new Date(conv.lastMessageAt).toLocaleDateString('fr-FR')}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {selectedConv ? (
          <>
            <div className="p-4 border-b border-surface-200">
              <p className="font-medium text-surface-900">Conversation</p>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <div className="text-center text-xs text-surface-400 py-8">
                Messages récents seront affichés ici
              </div>
              <div ref={bottomRef} />
            </div>
            <div className="p-4 border-t border-surface-200 flex gap-2">
              <input
                className="flex-1 rounded-xl border border-surface-300 px-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-400/20"
                placeholder="Écrivez un message..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              />
              <Button size="sm" onClick={handleSend} disabled={!content.trim()}>
                Envoyer
              </Button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-surface-400">
            <div className="text-center">
              <MessageIcon className="h-12 w-12 mx-auto mb-3" />
              <p>Sélectionnez une conversation</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
