export class NotificationService {
  private static instance: NotificationService
  private hasPermission = false

  private constructor() {
    this.checkPermission()
  }

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService()
    }
    return NotificationService.instance
  }

  private checkPermission() {
    if (typeof window !== "undefined" && "Notification" in window) {
      this.hasPermission = Notification.permission === "granted"
    }
  }

  async requestPermission(): Promise<boolean> {
    if (typeof window === "undefined" || !("Notification" in window)) {
      console.log("[v0] Browser does not support notifications")
      return false
    }

    if (Notification.permission === "granted") {
      this.hasPermission = true
      return true
    }

    if (Notification.permission === "denied") {
      console.log("[v0] Notification permission denied")
      return false
    }

    try {
      const permission = await Notification.requestPermission()
      this.hasPermission = permission === "granted"
      console.log("[v0] Notification permission:", permission)
      return this.hasPermission
    } catch (error) {
      console.error("[v0] Error requesting notification permission:", error)
      return false
    }
  }

  showNotification(
    title: string,
    options: {
      body?: string
      icon?: string
      badge?: string
      tag?: string
      data?: any
    } = {},
  ) {
    if (typeof window === "undefined" || !this.hasPermission) {
      console.log("[v0] No notification permission or not in browser, skipping notification")
      return null
    }

    try {
      const notification = new Notification(title, {
        body: options.body,
        icon: options.icon || "/favicon.ico",
        badge: options.badge || "/favicon.ico",
        tag: options.tag,
        data: options.data,
        requireInteraction: false,
        silent: false,
      })

      // Auto-close after 5 seconds
      setTimeout(() => {
        notification.close()
      }, 5000)

      console.log("[v0] Browser notification shown:", title)
      return notification
    } catch (error) {
      console.error("[v0] Error showing notification:", error)
      return null
    }
  }

  showNudgeNotification(nudge: {
    headline: string
    sub_copy: string
    emoji?: string | null
    type: string
  }) {
    const title = `${nudge.emoji || "💰"} ${nudge.headline}`
    this.showNotification(title, {
      body: nudge.sub_copy,
      tag: `nudge-${nudge.type}`,
      data: { type: "nudge", nudgeType: nudge.type },
    })
  }

  showEmailProcessedNotification() {
    this.showNotification("📧 Transactions Fetched!", {
      body: "Your email transactions have been successfully processed and are now available in your dashboard.",
      tag: "emails-processed",
      data: { type: "email-processed" },
    })
  }
}

export const notificationService = typeof window !== "undefined" ? NotificationService.getInstance() : null
