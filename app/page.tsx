// Landing page - AppInitializer will handle routing based on auth status
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    // Check if onboarding is completed
    const hasCompletedOnboarding = localStorage.getItem('onboarding_completed');
    
    if (!hasCompletedOnboarding) {
      // First time user - show onboarding
      router.replace('/onboarding/step-1');
    }
    // If onboarding is completed, AppInitializer will handle routing to dashboard or login
  }, [router]);

  // Show nothing while redirecting
  return null;
}
