'use client';

import { useEffect } from 'react';
import { useAuthCheck } from '@/hooks/use-auth-check';

export function AppInitializer({ children }: { children: React.ReactNode }) {
  const { isChecking } = useAuthCheck();

  if (isChecking) {
    // Show nothing while checking (splash screen is visible on mobile)
    // For web, you could show a loading screen here
    return (
      <div className="fixed inset-0 bg-[#F5F1E8] flex items-center justify-center">
        <div className="text-center">
          <img 
            src="/MoneyPal_new_logo.png" 
            alt="MoneyPal" 
            className="w-32 h-32 mx-auto mb-4 animate-pulse"
          />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

