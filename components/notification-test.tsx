'use client';

import { useState } from 'react';
import { usePushNotificationsContext } from '@/components/push-notifications-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, Smartphone } from 'lucide-react';

export function NotificationTest() {
  const { isSupported, isRegistered, token, error, refreshToken } = usePushNotificationsContext();
  const [isLoading, setIsLoading] = useState(false);

  const sendTestNotification = async () => {
    if (!token) return;
    
    setIsLoading(true);
    try {
      // Get current user ID from Supabase
      const { createClient } = await import('@/lib/supabase/client');
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        console.error('No authenticated user found');
        return;
      }

      const response = await fetch('/api/push-notifications/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          title: 'Test Notification',
          body: 'This is a test push notification from MoneyPal!',
          type: 'test',
          data: {
            timestamp: new Date().toISOString(),
          },
        }),
      });

      if (response.ok) {
        console.log('Test notification sent successfully');
      } else {
        console.error('Failed to send test notification');
      }
    } catch (error) {
      console.error('Error sending test notification:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isSupported) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5" />
            Push Notifications
          </CardTitle>
          <CardDescription>
            Push notifications are only supported on mobile devices
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Badge variant="secondary">Web Browser</Badge>
          <p className="text-sm text-muted-foreground mt-2">
            Open this app on a mobile device to test push notifications
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Smartphone className="h-5 w-5" />
          Push Notifications
        </CardTitle>
        <CardDescription>
          Test push notification functionality
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Status:</span>
            {isRegistered ? (
              <Badge variant="default" className="flex items-center gap-1">
                <CheckCircle className="h-3 w-3" />
                Registered
              </Badge>
            ) : (
              <Badge variant="secondary">Not Registered</Badge>
            )}
          </div>
          
          {error && (
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">{error}</span>
            </div>
          )}
        </div>

        {token && (
          <div className="space-y-2">
            <span className="text-sm font-medium">FCM Token:</span>
            <div className="p-2 bg-muted rounded text-xs font-mono break-all">
              {token.substring(0, 50)}...
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button 
            onClick={refreshToken} 
            variant="outline" 
            size="sm"
            disabled={isLoading}
          >
            Refresh Token
          </Button>
          
          <Button 
            onClick={sendTestNotification} 
            size="sm"
            disabled={!isRegistered || isLoading}
          >
            {isLoading ? 'Sending...' : 'Send Test'}
          </Button>
        </div>

        {!isRegistered && !error && (
          <p className="text-sm text-muted-foreground">
            Grant permission to enable push notifications
          </p>
        )}
      </CardContent>
    </Card>
  );
}
