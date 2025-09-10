// Global deep link handler
let deepLinkHandler: ((url: string) => void) | null = null

export const setDeepLinkHandler = (handler: (url: string) => void) => {
  deepLinkHandler = handler
}

export const initializeDeepLinkHandling = async () => {
  try {
    // Listen for native deep link events from MainActivity
    window.addEventListener("native-deep-link", (event: any) => {
      if (event.detail?.url && deepLinkHandler) {
        deepLinkHandler(event.detail.url)
      }
    })

    // Dynamic import to avoid build issues in web
    const { App } = await import("@capacitor/app")

    // Handle cold starts - when app is launched from deep link
    const launchUrl = await App.getLaunchUrl()
    if (launchUrl && launchUrl.url) {
      if (deepLinkHandler) {
        deepLinkHandler(launchUrl.url)
      }
    }

    // Listen for appUrlOpen events (when app is already running)
    App.addListener("appUrlOpen", (event) => {
      if (deepLinkHandler) {
        deepLinkHandler(event.url)
      }
    })
  } catch (error) {}
}

// Handle OAuth deep links specifically
export const handleOAuthDeepLink = (url: string) => {
  if (url.includes("oauth-success")) {
    try {
      sessionStorage.removeItem("suppressAutoRedirect")
      localStorage.setItem("gmailConnected", "1")
    } catch {}
    // Dispatch custom event for OAuth success
    window.dispatchEvent(
      new CustomEvent("oauth-success", {
        detail: { url },
      }),
    )
  } else if (url.includes("oauth-error")) {
    try {
      sessionStorage.removeItem("suppressAutoRedirect")
    } catch {}
    // Dispatch custom event for OAuth error
    window.dispatchEvent(
      new CustomEvent("oauth-error", {
        detail: { url },
      }),
    )
  } else {
  }
}
