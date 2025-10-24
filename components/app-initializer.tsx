'use client';

import { useEffect } from 'react';
import { useAuthCheck } from '@/hooks/use-auth-check';
import { isMobileApp } from '@/lib/platform-config';

export function AppInitializer({ children }: { children: React.ReactNode }) {
  const { isChecking } = useAuthCheck();

  if (isChecking) {
    // On mobile: Let native splash screen handle the loading state
    // On web: Show custom loading screen with logo
    if (isMobileApp()) {
      return null; // Native splash screen is already visible
    } else {
      // Web platform - show custom splash screen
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
  }

  return <>{children}</>;
}
