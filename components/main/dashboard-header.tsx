"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Bell, UserCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { NotificationPopup } from "./notification-popup"

export function DashboardHeader() {
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)
  const unreadNotifications = 2

  return (
    <>
      <div className="flex items-center justify-between p-4 border-b border-border/50 bg-background/95 backdrop-blur-xl">
        <Button asChild variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
          <Link href="/profile">
            <Avatar className="h-10 w-10 border-2 border-green-500/20 hover:border-green-500/40 transition-colors">
              <AvatarImage src="/placeholder.svg" alt="Profile" />
              <AvatarFallback className="bg-green-500 text-white hover:bg-green-600 transition-colors">
                <UserCircle className="h-5 w-5" />
              </AvatarFallback>
            </Avatar>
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
