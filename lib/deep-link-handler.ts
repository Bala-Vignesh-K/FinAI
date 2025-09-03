// Global deep link handler
let deepLinkHandler: ((url: string) => void) | null = null

export const setDeepLinkHandler = (handler: (url: string) => void) => {
  deepLinkHandler = handler
}

export const initializeDeepLinkHandling = async () => {
  try {
    console.log('🚀 Initializing Capacitor deep link handling...')
    
    // Listen for native deep link events from MainActivity
    window.addEventListener('native-deep-link', (event: any) => {
      console.log('🎯 Native deep link event received:', event.detail)
      if (event.detail?.url && deepLinkHandler) {
        console.log('✅ Processing native deep link:', event.detail.url)
        deepLinkHandler(event.detail.url)
      }
    })
    
    // Dynamic import to avoid build issues in web
    const { App } = await import('@capacitor/app')
    
    // Handle cold starts - when app is launched from deep link
    const launchUrl = await App.getLaunchUrl()
    if (launchUrl && launchUrl.url) {
      console.log('❄️ Cold start deep link detected:', launchUrl.url)
      if (deepLinkHandler) {
        deepLinkHandler(launchUrl.url)
      }
    }
    
    // Listen for appUrlOpen events (when app is already running)
    App.addListener('appUrlOpen', (event) => {
      console.log('🎯 appUrlOpen event received:', event.url)
      if (deepLinkHandler) {
        deepLinkHandler(event.url)
      }
    })
    
    console.log('✅ Deep link handling initialized successfully')
  } catch (error) {
    console.error('❌ Failed to initialize deep link handling:', error)
  }
}

// Handle OAuth deep links specifically
export const handleOAuthDeepLink = (url: string) => {
  console.log('🔗 Processing OAuth deep link:', url)
  
  if (url.includes('oauth-success')) {
    console.log('✅ OAuth success detected')
    try {
      sessionStorage.removeItem('suppressAutoRedirect')
      localStorage.setItem('gmailConnected', '1')
    } catch {}
    // Dispatch custom event for OAuth success
    window.dispatchEvent(new CustomEvent('oauth-success', { 
      detail: { url } 
    }))
  } else if (url.includes('oauth-error')) {
    console.log('❌ OAuth error detected')
    try { sessionStorage.removeItem('suppressAutoRedirect') } catch {}
    // Dispatch custom event for OAuth error
    window.dispatchEvent(new CustomEvent('oauth-error', { 
      detail: { url } 
    }))
  } else {
    console.log('⏭️ Non-OAuth deep link ignored:', url)
  }
}
