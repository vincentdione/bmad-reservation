import { Suspense, type ReactNode } from 'react';
import { Spinner } from '@/components/ui/Spinner';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-accent-ivory via-brand-50 to-accent-sand flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Suspense fallback={<div className="flex justify-center py-20"><Spinner size="lg" /></div>}>
          {children}
        </Suspense>
      </div>
    </div>
  );
}
