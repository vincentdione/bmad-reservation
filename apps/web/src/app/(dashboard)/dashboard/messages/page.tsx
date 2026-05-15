'use client';

import { useConversations } from '@/lib/query';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { MessageIcon } from '@/components/ui/Icons';

export default function MessagesPage() {
  const { data: conversations, isLoading } = useConversations();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-surface-900">Messages</h1>
        <p className="text-surface-500 mt-1">Vos conversations</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : !conversations || conversations.length === 0 ? (
        <Card className="p-12 text-center">
          <MessageIcon className="h-12 w-12 text-surface-300 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-surface-900 mb-1">Aucun message</h2>
          <p className="text-surface-500">Vous n&apos;avez pas encore de conversation.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {conversations.map((conv) => (
            <Card key={conv.id} variant="interactive" className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-surface-900 text-sm truncate">
                    {conv.lastMessageContent || 'Nouvelle conversation'}
                  </p>
                  <p className="text-xs text-surface-500 mt-0.5">
                    {conv.lastMessageAt
                      ? new Date(conv.lastMessageAt).toLocaleDateString('fr-FR')
                      : 'Récemment'}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
