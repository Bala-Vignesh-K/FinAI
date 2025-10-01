import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { toast } from 'sonner';

export interface PushNotificationState {
  isSupported: boolean;
  isRegistered: boolean;
  token: string | null;
  error: string | null;
}

export const usePushNotifications = () => {
  const [state, setState] = useState<PushNotificationState>({
    isSupported: false,
    isRegistered: false,
    token: null,
    error: null,
  });

  useEffect(() => {
    // Check if push notifications are supported
    const isSupported = Capacitor.isNativePlatform();
    setState(prev => ({ ...prev, isSupported }));

    if (!isSupported) {
      return;
    }

    // Wait for Supabase session before initializing push
    const initializePushNotifications = async () => {
      try {
        const { createClient } = await import('@/lib/supabase/client');
        const supabase = createClient();

        // Poll for session up to ~5s to avoid racing login
        let attempts = 0;
        while (attempts < 10) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) break;
          await new Promise(r => setTimeout(r, 500));
          attempts += 1;
        }

        const { PushNotifications } = await import('@capacitor/push-notifications');
        
        // Request permission to use push notifications
        const result = await PushNotifications.requestPermissions();
        if (result.receive === 'granted') {
          // Register with the push notification service
          await PushNotifications.register();
        } else {
          setState(prev => ({ 
            ...prev, 
            error: 'Push notification permission denied' 
          }));
        }

        // Listen for registration success
        PushNotifications.addListener('registration', (token: any) => {
          console.log('Push registration success, token:', token.value);
          setState(prev => ({ 
            ...prev, 
            isRegistered: true, 
            token: token.value,
            error: null 
          }));
          
          // Send token to your server
          sendTokenToServer(token.value);
        });

        // Listen for registration errors
        PushNotifications.addListener('registrationError', (error: any) => {
          console.error('Error on registration:', error);
          setState(prev => ({ 
            ...prev, 
            error: `Registration error: ${error.message}` 
          }));
        });

        // Listen for incoming push notifications
        PushNotifications.addListener('pushNotificationReceived', (notification: any) => {
          console.log('Push received:', notification);
          // Handle the received notification (e.g., show in-app notification)
          handleNotificationReceived(notification);
        });

        // Listen for push notification actions
        PushNotifications.addListener('pushNotificationActionPerformed', (notification: any) => {
          console.log('Push action performed:', notification);
          // Handle the action performed (e.g., navigate to specific screen)
          handleNotificationAction(notification);
        });

        // Cleanup listeners on unmount
        return () => {
          PushNotifications.removeAllListeners();
        };
      } catch (error) {
        console.error('Error initializing push notifications:', error);
        setState(prev => ({ 
          ...prev, 
          error: `Failed to initialize push notifications: ${error}` 
        }));
      }
    };

    initializePushNotifications();
  }, []);

  const sendTokenToServer = async (token: string) => {
    try {
      const { createClient } = await import('@/lib/supabase/client');
      const supabase = createClient();

      // Ensure user exists; retry briefly if needed
      let userId: string | null = null;
      for (let i = 0; i < 6; i++) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) { userId = user.id; break; }
        await new Promise(r => setTimeout(r, 500));
      }

      const response = await fetch('/api/push-notifications/register-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token, userId }),
      });

      if (!response.ok) {
        throw new Error('Failed to register token');
      }

      console.log('Token registered successfully');
    } catch (error) {
      console.error('Error registering token:', error);
      setState(prev => ({ 
        ...prev, 
        error: `Failed to register token: ${error}` 
      }));
    }
  };

  const handleNotificationReceived = (notification: any) => {
    // Handle notification received while app is in foreground
    // You can show a toast, update UI, etc.
    console.log('Notification received in foreground:', notification);
    const title = notification?.title || notification?.notification?.title || 'Notification';
    const body = notification?.body || notification?.notification?.body || '';
    try {
      toast(title, { description: body });
    } catch {}
  };

  const handleNotificationAction = (notification: any) => {
    // Handle notification tap/action
    // You can navigate to specific screens based on notification data
    console.log('Notification action performed:', notification);
  };

  return {
    ...state,
    // Expose methods for manual token refresh if needed
    refreshToken: () => {
      if (state.isSupported) {
        // dynamic import to avoid SSR/global issues
        import('@capacitor/push-notifications').then(({ PushNotifications }) => {
          PushNotifications.register();
        }).catch(() => {});
      }
    },
  };
};
