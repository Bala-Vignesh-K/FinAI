import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';

export function useAuthCheck() {
  const [isChecking, setIsChecking] = useState(true);
  const router = useRouter();
  const isMobile = Capacitor.isNativePlatform();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log('🔐 Checking authentication status...');
        
        // Dynamically import Supabase client
        const { createClient } = await import('@/lib/supabase/client');
        const supabase = createClient();

        // Check if user has a valid session
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          console.error('Auth check error:', error);
        }

        // Check if this is first time user (no onboarding completed flag)
        const hasCompletedOnboarding = localStorage.getItem('onboarding_completed');

        console.log('Session:', session ? '✅ Valid' : '❌ None');
        console.log('Onboarding completed:', hasCompletedOnboarding || 'No');

        // Determine where to route
        if (session) {
          // User is logged in
          console.log('✅ User authenticated, routing to dashboard');
          router.replace('/dashboard');
        } else if (!hasCompletedOnboarding) {
          // First time user - let them go through onboarding
          console.log('📱 First time user, allowing onboarding flow');
          // Don't navigate, let them go through onboarding naturally
          if (window.location.pathname === '/') {
            router.replace('/onboarding/step-1');
          }
        } else if (!session && hasCompletedOnboarding) {
          // Returning user who is logged out - go to login
          console.log('🔓 Returning user logged out, routing to login');
          router.replace('/login');
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        // On error, default to landing page
        router.replace('/');
      } finally {
        setIsChecking(false);
        
        // Hide splash screen after routing decision
        if (isMobile) {
          setTimeout(async () => {
            try {
              await SplashScreen.hide({ fadeOutDuration: 300 });
              console.log('✅ Splash screen hidden');
            } catch (error) {
              console.error('Error hiding splash:', error);
            }
          }, 100);
        }
      }
    };

    checkAuth();
  }, [router, isMobile]);

  return { isChecking };
}

