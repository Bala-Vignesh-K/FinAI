"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Bell, UserCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { NotificationPopup } from "./notification-popup"

export function DashboardHeader() {
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)
  const [unreadNotifications, setUnreadNotifications] = useState(0)

  useEffect(() => {
    // Simulate fetching unread notifications from an API or database
    // Replace this with your actual data fetching logic
    const fetchUnreadNotifications = async () => {
      // Example:
      // const response = await fetch('/api/notifications/unread');
      // const data = await response.json();
      // setUnreadNotifications(data.count);

      // Simulate a delay and some random unread notifications
      setTimeout(() => {
        const randomCount = Math.floor(Math.random() * 5)
        setUnreadNotifications(randomCount)
      }, 500)
    }

    fetchUnreadNotifications()
  }, [])

  return (
    <>
      <div className="flex items-center justify-between p-4 border-b border-border/50 bg-background/95 backdrop-blur-xl">
        <Button asChild variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
          <Link href="/profile">
            <UserCircle className="h-6 w-6" />
          </Link>
        </Button>

        <div className="text-center">
          <h1 className="text-xl font-bold cred-heading">FinAI</h1>
          <p className="text-xs text-muted-foreground">Good morning!</p>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full hover:bg-muted/50"
          onClick={() => setIsNotificationOpen(true)}
        >
          <Bell className="h-5 w-5" />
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

      <NotificationPopup isOpen={isNotificationOpen} onClose={() => setIsNotificationOpen(false)} />
    </>
  )
}
