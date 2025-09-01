"use client"

import { useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import { notificationService } from "@/lib/notifications"

interface Nudge {
  id: string
  emoji: string | null
  headline: string
  sub_copy: string
  type: string
  created_at: string
  is_read: boolean
}

export function useNudgeMonitor(userId: string | null) {
  const supabase = createClient()
  const lastNudgeCountRef = useRef<number>(0)
  const hasInitializedRef = useRef<boolean>(false)

  useEffect(() => {
    if (!userId) return

    const checkForNewNudges = async () => {
      try {
        const { data, error } = await supabase
          .from("nudges")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })

        if (error) {
          console.error("[v0] Error checking nudges:", error)
          return
        }

        const currentNudgeCount = data?.length || 0

        // If this is the first check, just store the count
        if (!hasInitializedRef.current) {
          lastNudgeCountRef.current = currentNudgeCount
          hasInitializedRef.current = true
          console.log("[v0] Initial nudge count:", currentNudgeCount)
          return
        }

        // If we have new nudges, show notifications for the latest ones
        if (currentNudgeCount > lastNudgeCountRef.current) {
          const newNudgesCount = currentNudgeCount - lastNudgeCountRef.current
          const newNudges = data?.slice(0, newNudgesCount) || []

          console.log("[v0] Found", newNudgesCount, "new nudges")

          // Show notifications for new nudges (max 3 to avoid spam)
          newNudges.slice(0, 3).forEach((nudge, index) => {
            setTimeout(() => {
              notificationService.showNudgeNotification(nudge)
            }, index * 1000) // Stagger notifications by 1 second
          })
        }

        lastNudgeCountRef.current = currentNudgeCount
      } catch (error) {
        console.error("[v0] Error in nudge monitoring:", error)
      }
    }

    // Check immediately
    checkForNewNudges()

    // Set up real-time subscription for new nudges
    const channel = supabase
      .channel(`nudges_${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "nudges",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          console.log("[v0] New nudge received via real-time:", payload.new)
          const newNudge = payload.new as Nudge

          // Show browser notification immediately
          setTimeout(() => {
            notificationService.showNudgeNotification(newNudge)
          }, 500)
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, supabase])
}
