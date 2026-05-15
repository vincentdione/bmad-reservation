'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/stores/auth';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/utils/cn';
import {
  HomeIcon,
  UserIcon,
  BuildingIcon,
  CalendarIcon,
  HeartIcon,
  MessageIcon,
  ShieldIcon,
  SettingsIcon,
  LayoutIcon,
} from '@/components/ui/Icons';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  roles?: string[];
}

const navItems: NavItem[] = [
  { href: '/dashboard', label: 'Tableau de bord', icon: <LayoutIcon className="h-5 w-5" /> },
  { href: '/dashboard/profile', label: 'Profil', icon: <UserIcon className="h-5 w-5" /> },
  { href: '/dashboard/bookings', label: 'Réservations', icon: <CalendarIcon className="h-5 w-5" /> },
  { href: '/dashboard/properties', label: 'Mes propriétés', icon: <BuildingIcon className="h-5 w-5" />, roles: ['HOST', 'ADMIN', 'SUPER_ADMIN'] },
  { href: '/dashboard/wishlists', label: 'Favoris', icon: <HeartIcon className="h-5 w-5" /> },
  { href: '/dashboard/messages', label: 'Messages', icon: <MessageIcon className="h-5 w-5" /> },
  { href: '/dashboard/admin', label: 'Administration', icon: <ShieldIcon className="h-5 w-5" />, roles: ['ADMIN', 'SUPER_ADMIN'] },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const userRole = user?.role || 'GUEST';

  const filteredNav = navItems.filter(
    (item) => !item.roles || item.roles.includes(userRole),
  );

  return (
    <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-r border-surface-200 h-screen sticky top-0">
      <Link href="/" className="flex items-center gap-2 px-6 h-16 border-b border-surface-200">
        <div className="h-8 w-8 rounded-lg bg-brand-500 flex items-center justify-center">
          <span className="text-white font-display font-bold text-sm">R</span>
        </div>
        <span className="font-display font-semibold text-lg text-surface-900">
          Réservation
        </span>
      </Link>

      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {filteredNav.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-surface-600 hover:bg-surface-50 hover:text-surface-900',
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-surface-200">
        <div className="flex items-center gap-3 mb-3">
          <Avatar
            src={user?.profile?.avatarUrl || undefined}
            alt={user?.profile?.displayName || user?.email || ''}
            size="sm"
          />
          <div className="min-w-0">
            <p className="text-sm font-medium text-surface-900 truncate">
              {user?.profile?.displayName || user?.email}
            </p>
            <p className="text-xs text-surface-500">{userRole.toLowerCase()}</p>
          </div>
        </div>
        <button
          onClick={() => logout()}
          className="w-full text-left text-sm text-surface-500 hover:text-red-500 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-50"
        >
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
