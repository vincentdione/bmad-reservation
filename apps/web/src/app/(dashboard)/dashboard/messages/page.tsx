'use client';

import { useConversations, useCurrentUser } from '@/lib/query';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { MessageIcon } from '@/components/ui/Icons';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "À l'instant";
  if (diffMins < 60) return `Il y a ${diffMins} min`;
  if (diffHours < 24) return `Il y a ${diffHours}h`;
  if (diffDays < 7) return `Il y a ${diffDays}j`;
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max) + '…' : str;
}

export default function MessagesPage() {
  const { data: conversations, isLoading } = useConversations();
  const { data: currentUser } = useCurrentUser();
  const searchParams = useSearchParams();
  const activeId = searchParams.get('conversationId');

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
        <div className="space-y-2">
          {conversations.map((conv: any) => {
            const isActive = conv.id === activeId;
            const unreadCount =
              conv.ownerId === currentUser?.id
                ? conv.ownerUnreadCount
                : conv.participantUnreadCount;

            const otherUser = conv.otherUser || conv.participant;
            const participantName = otherUser?.profile?.firstName || otherUser?.firstName || 'Utilisateur';

            return (
              <Link key={conv.id} href={`/dashboard/messages/${conv.id}`}>
                <Card
                  variant="interactive"
                  className={`p-4 ${isActive ? 'ring-2 ring-brand-500 border-brand-500' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={otherUser?.profile?.avatarUrl || otherUser?.avatarUrl}
                      alt={participantName}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-surface-900 text-sm truncate">
                          {participantName}
                        </p>
                        {conv.lastMessageAt && (
                          <span className="text-xs text-surface-400 shrink-0">
                            {formatRelativeTime(conv.lastMessageAt)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-xs text-surface-500 truncate">
                          {conv.lastMessageContent
                            ? truncate(conv.lastMessageContent, 60)
                            : 'Nouvelle conversation'}
                        </p>
                        {unreadCount > 0 && (
                          <Badge variant="primary" className="shrink-0 h-5 min-w-[20px] flex items-center justify-center text-[10px] px-1.5">
                            {unreadCount}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
