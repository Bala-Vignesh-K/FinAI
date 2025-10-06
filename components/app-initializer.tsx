'use client';

import { useEffect } from 'react';
import { useAuthCheck } from '@/hooks/use-auth-check';

export function AppInitializer({ children }: { children: React.ReactNode }) {
  const { isChecking } = useAuthCheck();

  if (isChecking) {
    // Show nothing while checking (splash screen is visible on mobile)
    // For web, show a clean loading screen with just the logo
    return (
      <div className="fixed inset-0 flex items-center justify-center" style={{ backgroundColor: '#bbbda0' }}>
        <img 
          src="/app-icon-new.png" 
          alt="MoneyPal" 
          className="w-96 h-96"
        />
      </div>
    );
  }

  return <>{children}</>;
}

