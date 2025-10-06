// Landing page - AppInitializer will handle routing based on auth status
'use client';

import { useEffect } from 'react';
import { useNavigate } from '@remix-run/react';

export default function HomePage() {
  const navigate = useNavigate();

  useEffect(() => {
    // Check if onboarding is completed
    const hasCompletedOnboarding = localStorage.getItem('onboarding_completed');
    
    if (!hasCompletedOnboarding) {
      // First time user - show onboarding
      navigate('/onboarding/step-1', { replace: true });
    }
    // If onboarding is completed, AppInitializer will handle routing to dashboard or login
  }, [navigate]);

  // Show nothing while redirecting
  return null;
}
