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

        // Poll for session up to ~10s to ensure user is fully loaded on dashboard
        let attempts = 0;
        while (attempts < 20) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            console.log('✅ Session found, proceeding with FCM initialization');
            break;
          }
          await new Promise(r => setTimeout(r, 500));
          attempts += 1;
        }
        
        if (attempts >= 20) {
          console.log('⚠️ No session found after 10s, skipping FCM initialization');
          return;
        }

        const { PushNotifications } = await import('@capacitor/push-notifications');
        
        // 1) Add listeners FIRST to avoid race conditions
        PushNotifications.addListener('registration', (token: any) => {
          console.log('Push registration success, token:', token.value);
          console.log('Platform:', Capacitor.getPlatform());
          
          const platform = Capacitor.getPlatform(); // 'ios' | 'android' | 'web'
          
          if (platform === 'ios') {
            console.log('iOS detected - ignoring APNs token, waiting for FCM token');
            // Ignore APNs; wait for FCM from native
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

        PushNotifications.addListener('registrationError', (error: any) => {
          console.error('Push registration error:', error);
          setState(prev => ({ 
            ...prev, 
            error: `Registration error: ${error.message}` 
          }));
        });

        PushNotifications.addListener('pushNotificationReceived', handleNotificationReceived);
        PushNotifications.addListener('pushNotificationActionPerformed', (notification: any) => {
          console.log('Push action performed:', notification);
          // Handle the action performed (e.g., navigate to specific screen)
          handleNotificationAction(notification);
        });
        
        // 2) Request permission and register AFTER listeners are set up
        const result = await PushNotifications.requestPermissions();
        if (result.receive === 'granted') {
          await PushNotifications.register();
        } else {
          setState(prev => ({ 
            ...prev, 
            error: 'Push notification permission denied' 
          }));
          return;
        }
        
        // For iOS, listen for FCM token from native side
        const platform = Capacitor.getPlatform();
        const isIOS = platform === 'ios';
        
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
          
          // Explicitly request FCM token from native after dashboard is fully loaded
          setTimeout(() => {
            console.log('📲 Requesting native to send FCM token...');
            console.log('📱 Dashboard should be loaded, requesting FCM token from native');
            
            // Trigger native to fetch and send the token
            // The native messaging delegate will call postFCMToJS when it has the token
            if ((window as any).webkit?.messageHandlers) {
              console.log('✅ WebKit message handlers available');
              // Try to trigger native FCM token fetch
              try {
                (window as any).webkit.messageHandlers.postFCMToJS?.postMessage({});
              } catch (error) {
                console.log('⚠️ Could not trigger native FCM fetch:', error);
              }
            } else {
              console.log('⚠️ WebKit message handlers not available yet');
            }
            
            // Native will automatically send via messaging delegate + postFCMToJS
            // We're giving it more time to ensure dashboard is fully loaded
          }, 3000); // Increased from 2000ms to 3000ms
          
          // Fallback: If no FCM token received after 10 seconds, try again
          setTimeout(() => {
            if (!state.isRegistered) {
              console.log('🔄 No FCM token received after 10s, retrying...');
              if ((window as any).webkit?.messageHandlers?.postFCMToJS) {
                try {
                  (window as any).webkit.messageHandlers.postFCMToJS.postMessage({});
                } catch (error) {
                  console.log('⚠️ Retry failed:', error);
                }
              }
            }
          }, 10000);
          
          // Cleanup listener
          return () => {
            document.removeEventListener('FCMTokenReceived', handleFCMToken);
            delete (window as any).fcmTokenCallback;
          };
        }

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
      for (let i = 0; i < 10; i++) { // Increased retries
        const { data: { user } } = await supabase.auth.getUser();
        if (user) { 
          userId = user.id; 
          console.log('✅ User found for FCM token registration:', userId);
          break; 
        }
        console.log(`⏳ Waiting for user session... attempt ${i + 1}/10`);
        await new Promise(r => setTimeout(r, 1000)); // Increased delay
      }

      if (!userId) {
        console.error('❌ No user found after 10s, cannot register FCM token');
        setState(prev => ({ 
          ...prev, 
          error: 'User not authenticated, cannot register FCM token' 
        }));
        return;
      }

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
