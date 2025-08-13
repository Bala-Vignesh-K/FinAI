"use client"

import { useEffect } from 'react'
import { 
  isCapacitor, 
  isNativePlatform, 
  getPlatform, 
  isMobileApp,
  getCurrentOrigin,
  getOAuthPlatform,
  getOAuthRedirectUri,
  getGoogleOAuthClientId
} from '@/lib/platform-config'

export function PlatformDetector() {
  useEffect(() => {
    // Run platform detection when component mounts
    console.log('🚀 Platform Detection Starting...')
    
    // Run all platform detection functions
    isCapacitor()
    isNativePlatform()
    getPlatform()
    isMobileApp()
    getCurrentOrigin()
    getOAuthPlatform()
    getOAuthRedirectUri()
    getGoogleOAuthClientId()
    
    console.log('🚀 Platform Detection Complete!')
  }, [])

  // This component doesn't render anything visible
  // Updated to trigger Vercel deployment with correct Git author
  return null
}
