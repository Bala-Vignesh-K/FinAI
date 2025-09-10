"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Bell, UserCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { NotificationPopup } from "./notification-popup"
import { createClient } from "@/lib/supabase/client"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"

const getTimeBasedGreeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return "Good Morning!"
  if (hour < 17) return "Good Afternoon!"
  return "Good Evening!"
}

export function DashboardHeader() {
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const supabase = createClient()

  useEffect(() => {
    const fetchUnreadCount = async () => {
      const {
        data: { user },
      } = await getCurrentUser()
      if (!user) return

      const { data, error } = await supabase.from("nudges").select("id").eq("user_id", user.id).eq("is_read", false)

      if (!error && data) {
        setUnreadNotifications(data.length)
      }
    }

    fetchUnreadCount()

    // Set up real-time subscription for nudges changes
    const channel = supabase
      .channel("nudges_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "nudges",
        },
        () => {
          fetchUnreadCount()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  return (
    <>
      <div className="flex items-center justify-between p-4 border-b border-border/50 bg-background/95 backdrop-blur-xl">
        <Button asChild variant="ghost" className="rounded-full hover:bg-muted/50 p-2">
          <Link href="/profile">
            <UserCircle className="h-20 w-20" />
          </Link>
        </Button>

        <div className="text-center">
          <h1 className="text-xl font-bold cred-heading">MoneyPal</h1>
          <p className="text-xs text-muted-foreground">{getTimeBasedGreeting()}</p>
        </div>

        <Button
          variant="ghost"
          className="relative rounded-full hover:bg-muted/50 p-2"
          onClick={() => setIsNotificationOpen(true)}
        >
          <Bell className="h-20 w-20" />
          {unreadNotifications > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-green-500 hover:bg-green-600 border-0"
            >
              {unreadNotifications}
            </Badge>
          )}
        </Button>
      </div>

      <NotificationPopup
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
        onNotificationRead={() => setUnreadNotifications((prev) => Math.max(0, prev - 1))}
        onAllNotificationsRead={() => setUnreadNotifications(0)}
      />
    </>
  )
}
