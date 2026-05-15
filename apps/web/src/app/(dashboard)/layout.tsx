import type { ReactNode } from 'react';
import { DashboardSidebar } from '@/components/layout/DashboardSidebar';
import { ProtectedRouteGuard } from '@/components/layout/ProtectedRouteGuard';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRouteGuard>
      <div className="flex min-h-screen bg-surface-50">
        <DashboardSidebar />
        <main className="flex-1 overflow-auto">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </div>
        </main>
      </div>
    </ProtectedRouteGuard>
  );
}
