'use client';

import { useEffect } from 'react';
import { useAuthCheck } from '@/hooks/use-auth-check';

export function AppInitializer({ children }: { children: React.ReactNode }) {
  const { isChecking } = useAuthCheck();

  if (isChecking) {
    // Show nothing while checking (splash screen is visible on mobile)
    // For web, show a clean loading screen with just the logo
    return (
      <div className="fixed inset-0 bg-[#F5F1E8] flex items-center justify-center">
        <img 
          src="/MoneyPal_new_logo.png" 
          alt="MoneyPal" 
          className="w-64 h-64 animate-pulse"
        />
      </div>
    );
  }

  return <>{children}</>;
}

