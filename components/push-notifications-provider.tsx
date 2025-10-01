'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { usePushNotifications } from '@/hooks/use-push-notifications';

interface PushNotificationsContextType {
  isSupported: boolean;
  isRegistered: boolean;
  token: string | null;
  error: string | null;
  refreshToken: () => void;
}

const PushNotificationsContext = createContext<PushNotificationsContextType | undefined>(undefined);

export function PushNotificationsProvider({ children }: { children: React.ReactNode }) {
  const pushNotifications = usePushNotifications();

  return (
    <PushNotificationsContext.Provider value={pushNotifications}>
      {children}
    </PushNotificationsContext.Provider>
  );
}

export function usePushNotificationsContext() {
  const context = useContext(PushNotificationsContext);
  if (context === undefined) {
    throw new Error('usePushNotificationsContext must be used within a PushNotificationsProvider');
  }
  return context;
}
