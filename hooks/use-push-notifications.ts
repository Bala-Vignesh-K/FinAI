import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';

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

    // Dynamically import Capacitor plugins to avoid SSR issues
    const initializePushNotifications = async () => {
      try {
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
      // TODO: Replace with your actual API endpoint
      const response = await fetch('/api/push-notifications/register-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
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

  const handleNotificationReceived = (notification: PushNotificationSchema) => {
    // Handle notification received while app is in foreground
    // You can show a toast, update UI, etc.
    console.log('Notification received in foreground:', notification);
  };

  const handleNotificationAction = (notification: ActionPerformed) => {
    // Handle notification tap/action
    // You can navigate to specific screens based on notification data
    console.log('Notification action performed:', notification);
  };

  return {
    ...state,
    // Expose methods for manual token refresh if needed
    refreshToken: () => {
      if (state.isSupported) {
        PushNotifications.register();
      }
    },
  };
};
