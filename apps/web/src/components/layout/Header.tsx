'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/stores/auth';
import { useTheme } from '@/providers/theme-provider';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { MenuIcon, CloseIcon, BellIcon, MessageIcon } from '@/components/ui/Icons';
import { NotificationDropdown } from '@/components/notifications/NotificationDropdown';

const navLinks = [
  { href: '/properties', label: 'Propriétés' },
  { href: '/how-it-works', label: 'Comment ça marche' },
];

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const { user, isAuthenticated, logout } = useAuthStore();
  const { theme, toggle } = useTheme();

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const displayName = user?.profile?.displayName || user?.email || '';

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-sm border-b border-surface-200">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-brand-500 flex items-center justify-center">
            <span className="text-white font-display font-bold text-sm">R</span>
          </div>
          <span className="font-display font-semibold text-xl text-surface-900 hidden sm:inline">
            Réservation
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-surface-600 hover:text-surface-900 transition-colors"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/host"
            className="text-sm font-medium text-brand-600 hover:text-brand-700 transition-colors"
          >
            Devenir hôte
          </Link>
        </nav>

        <div className="flex items-center gap-1">
          <button
            onClick={toggle}
            className="p-2 text-surface-500 hover:text-surface-700 transition-colors"
            title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          {isHydrated && isAuthenticated ? (
            <>
              <NotificationDropdown />
              <Link
                href="/dashboard/messages"
                className="p-2 text-surface-500 hover:text-surface-700 transition-colors"
              >
                <MessageIcon className="h-5 w-5" />
              </Link>
              <div className="flex items-center gap-3 pl-3 border-l border-surface-200">
                <Link href="/dashboard" className="flex items-center gap-2 group">
                  <Avatar src={user?.profile?.avatarUrl || undefined} alt={displayName} size="sm" />
                  <span className="hidden lg:inline text-sm font-medium text-surface-700 group-hover:text-surface-900">
                    {displayName}
                  </span>
                </Link>
                <Button variant="ghost" size="sm" onClick={() => logout()}>
                  Déconnexion
                </Button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Connexion
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="primary" size="sm">
                  Inscription
                </Button>
              </Link>
            </div>
          )}

          <button
            className="md:hidden p-2 text-surface-600"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
          >
            {menuOpen ? <CloseIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-surface-200 bg-white px-4 py-4 space-y-3">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="block text-sm font-medium text-surface-600 hover:text-surface-900"
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          {isHydrated && isAuthenticated && (
            <button
              onClick={() => { logout(); setMenuOpen(false); }}
              className="block text-sm font-medium text-red-500"
            >
              Déconnexion
            </button>
          )}
        </div>
      )}
    </header>
  );
}
