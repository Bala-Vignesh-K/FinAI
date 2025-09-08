/**
 * Platform detection utilities for Capacitor
 */

export const isCapacitor = (): boolean => {
  if (typeof window === 'undefined') return false;
  return 'Capacitor' in window;
};

export const isNativePlatform = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (!isCapacitor()) return false;
  
  try {
    // @ts-ignore - Capacitor types
    return window.Capacitor?.isNativePlatform() || false;
  } catch {
    return false;
  }
};

export const getPlatform = (): 'web' | 'android' | 'ios' => {
  if (!isNativePlatform()) return 'web';
  
  try {
    // @ts-ignore - Capacitor types
    const platform = window.Capacitor?.getPlatform();
    if (platform === 'android') return 'android';
    if (platform === 'ios') return 'ios';
    return 'web';
  } catch {
    return 'web';
  }
};

export const getCurrentOrigin = (): string => {
  if (typeof window === 'undefined') return '';
  return window.location.origin;
};

/**
 * Get the platform for OAuth purposes
 * This is used to determine which OAuth flow to use
 */
export const getOAuthPlatform = (): 'web' | 'android' | 'ios' => {
  return getPlatform();
};

/**
 * Check if we're in a mobile app context
 */
export const isMobileApp = (): boolean => {
  const platform = getPlatform();
  return platform === 'android' || platform === 'ios';
};

/**
 * Get the appropriate OAuth redirect URI for the current platform
 */
export const getOAuthRedirectUri = (): string => {
  const platform = getOAuthPlatform();
  
  if (platform === 'android') {
    return 'com.unmay.moneypal://oauth';
  } else if (platform === 'ios') {
    return 'com.unmay.moneypal://oauth';
  } else {
    // Web platform
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/api/auth/google/callback`;
    }
    return '/api/auth/google/callback';
  }
};

/**
 * Get the Google OAuth client ID (single ID for all platforms)
 */
export const getGoogleOAuthClientId = (): string => {
  return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
};
