import { useEffect, useState } from 'react';
import { useNavigate } from '@remix-run/react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';

export function useAuthCheck() {
  const [isChecking, setIsChecking] = useState(true);
  const navigate = useNavigate();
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
          navigate('/dashboard', { replace: true });
        } else if (!hasCompletedOnboarding) {
          // First time user - let them go through onboarding
          console.log('📱 First time user, allowing onboarding flow');
          // Don't navigate, let them go through onboarding naturally
          if (window.location.pathname === '/') {
            navigate('/onboarding/step-1', { replace: true });
          }
        } else if (!session && hasCompletedOnboarding) {
          // Returning user who is logged out - go to login
          console.log('🔓 Returning user logged out, routing to login');
          navigate('/login', { replace: true });
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        // On error, default to landing page
        navigate('/', { replace: true });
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
  }, [navigate, isMobile]);

  return { isChecking };
}

