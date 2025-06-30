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
  const unreadNotifications = 2 // This would come from your state/API

  return (
    <>
      <div className="flex items-center justify-between p-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 dark:bg-background/90 dark:backdrop-blur-enhanced">
        <Button asChild variant="ghost" size="icon" className="rounded-full">
          <Link href="/profile">
            <Avatar className="h-8 w-8 border-2 border-[#036704]/20 hover:border-[#036704]/40 transition-colors">
              <AvatarImage src="/placeholder.svg" alt="Profile" />
              <AvatarFallback className="bg-[#036704] text-white hover:bg-[#025a03] transition-colors">
                <UserCircle className="h-5 w-5" />
              </AvatarFallback>
            </Avatar>
          </Link>
        </Button>

        <h1 className="text-xl font-semibold text-[#036704]">Dashboard</h1>

        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full"
          onClick={() => setIsNotificationOpen(true)}
        >
          <Bell className="h-5 w-5" />
          {unreadNotifications > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-[#036704] hover:bg-[#025a03]"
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
