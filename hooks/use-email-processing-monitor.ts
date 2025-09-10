"use client"

import { useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import { notificationService } from "@/lib/notifications"

export function useEmailProcessingMonitor(userId: string | null) {
  const supabase = createClient()
  const lastEmailStatusRef = useRef<boolean | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const hasShownNotification = async (userId: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from("user_state")
        .select("user_preferences")
        .eq("user_id", userId)
        .single()

      if (error || !data) return false

      const preferences = data.user_preferences || {}
      return preferences.emailProcessingNotificationShown === true
    } catch (error) {
      return false
    }
  }

  const markNotificationShown = async (userId: string): Promise<void> => {
    try {
      // Get existing preferences
      const { data: existingData } = await supabase
        .from("user_state")
        .select("user_preferences")
        .eq("user_id", userId)
        .single()

      const existingPreferences = existingData?.user_preferences || {}

      // Update with new preference
      const { error } = await supabase.from("user_state").upsert(
        {
          user_id: userId,
          user_preferences: {
            ...existingPreferences,
            emailProcessingNotificationShown: true,
          },
        },
        {
          onConflict: "user_id",
        },
      )

      if (error) {
      }
    } catch (error) {}
  }

  useEffect(() => {
    if (!userId) return

    const checkEmailStatus = async () => {
      try {
        const { data, error } = await supabase
          .from("user_profiles")
          .select("past_emails_read")
          .eq("user_id", userId)
          .single()

        if (error) {
          console.error("[v0] Error checking email status:", error)
          return
        }

        const currentStatus = data?.past_emails_read || false

        // If this is the first check, store the status
        if (lastEmailStatusRef.current === null) {
          lastEmailStatusRef.current = currentStatus

          if (currentStatus && !(await hasShownNotification(userId))) {
            notificationService.showEmailProcessedNotification()
            await markNotificationShown(userId)
          }
          return
        }

        // If status changed from false to true, show notification
        if (!lastEmailStatusRef.current && currentStatus) {
          notificationService.showEmailProcessedNotification()
          await markNotificationShown(userId)
        }

        lastEmailStatusRef.current = currentStatus
      } catch (error) {
        console.error("[v0] Error in email status check:", error)
      }
    }

    // Check immediately
    checkEmailStatus()

    // Then check every 10 seconds
    intervalRef.current = setInterval(checkEmailStatus, 10000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [userId, supabase])
}
