'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { BellIcon } from '@/components/ui/Icons';
import { useNotifications, useUnreadCount, useMarkAllRead } from '@/lib/query';
import { cn } from '@/lib/utils/cn';

export function NotificationDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data: countData } = useUnreadCount();
  const { data, fetchNextPage, hasNextPage } = useNotifications({ limit: 10 });
  const markAllRead = useMarkAllRead();

  const notifications = data?.pages?.flatMap((p) => p?.items || []) || [];
  const unreadCount = countData?.count || 0;

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 text-surface-500 hover:text-surface-700 transition-colors"
      >
        <BellIcon className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-modal border border-surface-200 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-surface-200">
            <h3 className="font-semibold text-surface-900 text-sm">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllRead.mutate()}
                className="text-xs text-brand-600 hover:text-brand-700 font-medium"
              >
                Tout marquer lu
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-surface-400">
                Aucune notification
              </div>
            ) : (
              notifications.map((n) => (
                <Link
                  key={n.id}
                  href={n.actionUrl || '#'}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'block px-4 py-3 hover:bg-surface-50 transition-colors border-b border-surface-100 last:border-0',
                    !n.readAt && 'bg-brand-50/50',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      'mt-1 h-2 w-2 rounded-full shrink-0',
                      n.readAt ? 'bg-transparent' : 'bg-brand-500',
                    )} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-surface-900">{n.title}</p>
                      <p className="text-xs text-surface-500 mt-0.5 line-clamp-2">{n.body}</p>
                      <p className="text-[10px] text-surface-400 mt-1">
                        {new Date(n.createdAt).toLocaleDateString('fr-FR', {
                          day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>

          <Link
            href="/dashboard/notifications"
            onClick={() => setOpen(false)}
            className="block text-center text-sm text-brand-600 hover:text-brand-700 font-medium py-3 border-t border-surface-200"
          >
            Voir toutes les notifications
          </Link>
        </div>
      )}
    </div>
  );
}
