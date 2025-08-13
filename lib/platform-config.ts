/**
 * Platform detection utilities for Capacitor
 */

export const isCapacitor = (): boolean => {
  if (typeof window === 'undefined') return false;
  const result = 'Capacitor' in window;
  console.log('🔍 Platform Detection - isCapacitor:', result);
  return result;
};

export const isNativePlatform = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (!isCapacitor()) return false;
  
  try {
    // @ts-ignore - Capacitor types
    const result = window.Capacitor?.isNativePlatform() || false;
    console.log('🔍 Platform Detection - isNativePlatform:', result);
    return result;
  } catch {
    console.log('🔍 Platform Detection - isNativePlatform: false (error)');
    return false;
  }
};

export const getPlatform = (): 'web' | 'android' | 'ios' => {
  if (!isNativePlatform()) {
    console.log('🔍 Platform Detection - Platform: web (not native)');
    return 'web';
  }
  
  try {
    // @ts-ignore - Capacitor types
    const platform = window.Capacitor?.getPlatform();
    let result: 'web' | 'android' | 'ios' = 'web';
    
    if (platform === 'android') result = 'android';
    else if (platform === 'ios') result = 'ios';
    
    console.log('🔍 Platform Detection - Platform:', result, '(Capacitor platform:', platform, ')');
    return result;
  } catch {
    console.log('🔍 Platform Detection - Platform: web (error getting platform)');
    return 'web';
  }
};

export const getCurrentOrigin = (): string => {
  if (typeof window === 'undefined') return '';
  const result = window.location.origin;
  console.log('🔍 Platform Detection - Current Origin:', result);
  return result;
};

/**
 * Get the platform for OAuth purposes
 * This is used to determine which OAuth flow to use
 */
export const getOAuthPlatform = (): 'web' | 'android' | 'ios' => {
  const result = getPlatform();
  console.log('🔍 Platform Detection - OAuth Platform:', result);
  return result;
};

/**
 * Check if we're in a mobile app context
 */
export const isMobileApp = (): boolean => {
  const platform = getPlatform();
  const result = platform === 'android' || platform === 'ios';
  console.log('🔍 Platform Detection - Is Mobile App:', result, '(platform:', platform, ')');
  return result;
};

/**
 * Get the appropriate OAuth redirect URI for the current platform
 */
export const getOAuthRedirectUri = (): string => {
  const platform = getOAuthPlatform();
  let result: string;
  
  if (platform === 'android') {
    result = 'com.moneypal.app://oauth';
  } else if (platform === 'ios') {
    result = 'com.moneypal.app://oauth';
  } else {
    // Web platform
    if (typeof window !== 'undefined') {
      result = `${window.location.origin}/api/auth/google/callback`;
    } else {
      result = '/api/auth/google/callback';
    }
  }
  
  console.log('🔍 Platform Detection - OAuth Redirect URI:', result, '(platform:', platform, ')');
  return result;
};

/**
 * Get the appropriate Google OAuth client ID for the current platform
 */
export const getGoogleOAuthClientId = (): string => {
  const platform = getOAuthPlatform();
  let result: string;
  
  if (platform === 'android') {
    result = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID_ANDROID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
  } else if (platform === 'ios') {
    result = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID_IOS || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
  } else {
    result = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
  }
  
  console.log('🔍 Platform Detection - Google OAuth Client ID:', result ? '✅ Set' : '❌ Missing', '(platform:', platform, ')');
  return result;
};
