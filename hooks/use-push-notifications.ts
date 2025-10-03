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
          console.log('Platform:', Capacitor.getPlatform());
          
          // Check if we're on iOS (including mobile platform)
          const platform = Capacitor.getPlatform();
          const isIOS = platform === 'ios' || platform === 'mobile';
          
          if (isIOS) {
            console.log('iOS detected (platform:', platform, ') - waiting for FCM token instead of APNs token');
            // Don't send the APNs token, wait for FCM token
            return;
          }
          
          // For Android, use the token directly (it's already FCM)
          setState(prev => ({ 
            ...prev, 
            isRegistered: true, 
            token: token.value,
            error: null 
          }));
          
          // Send token to your server with platform info
          sendTokenToServer(token.value, platform);
        });
        
        // For iOS (including mobile platform), listen for FCM token from native side
        const platform = Capacitor.getPlatform();
        const isIOS = platform === 'ios' || platform === 'mobile';
        
        if (isIOS) {
          const handleFCMToken = (event: any) => {
            const fcmToken = event.detail;
            console.log('iOS FCM token received from native:', fcmToken);
            console.log('Sending FCM token to server...');
            setState(prev => ({ 
              ...prev, 
              isRegistered: true, 
              token: fcmToken,
              error: null 
            }));
            sendTokenToServer(fcmToken, 'ios');
          };
          
          // Set up global callback for FCM token
          (window as any).fcmTokenCallback = (token: string) => {
            console.log('iOS FCM token received via callback:', token);
            console.log('Sending FCM token to server via callback...');
            setState(prev => ({ 
              ...prev, 
              isRegistered: true, 
              token: token,
              error: null 
            }));
            sendTokenToServer(token, 'ios');
          };
          
          // Listen for the custom FCM token notification
          document.addEventListener('FCMTokenReceived', handleFCMToken);
          
          // Fallback: Check for FCM token after a delay
          setTimeout(() => {
            console.log('Checking for FCM token in UserDefaults...');
            // This will be handled by the native side
          }, 3000);
          
          // Cleanup listener
          return () => {
            document.removeEventListener('FCMTokenReceived', handleFCMToken);
            delete (window as any).fcmTokenCallback;
          };
        }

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

  const sendTokenToServer = async (token: string, platform: string) => {
    try {
      console.log('sendTokenToServer called with:', { token: token.substring(0, 20) + '...', platform });
      
      const { createClient } = await import('@/lib/supabase/client');
      const supabase = createClient();

      // Ensure user exists; retry briefly if needed
      let userId: string | null = null;
      for (let i = 0; i < 6; i++) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) { userId = user.id; break; }
        await new Promise(r => setTimeout(r, 500));
      }

      console.log('User ID:', userId);

      const response = await fetch('/api/push-notifications/register-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token, userId, platform }),
      });

      console.log('Server response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Server error response:', errorText);
        throw new Error(`Failed to register token: ${errorText}`);
      }

      const result = await response.json();
      console.log('Token registered successfully:', result);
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
