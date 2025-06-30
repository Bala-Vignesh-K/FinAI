"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Bell, TrendingUp, Target, Lightbulb, ShoppingCart } from "lucide-react"
import Link from "next/link"

interface Notification {
  id: string
  emoji: string
  icon: React.ReactNode
  headline: string
  subCopy: string
  ctaText: string
  ctaLink: string
  timestamp: string
  isRead: boolean
}

const mockNotifications: Notification[] = [
  {
    id: "1",
    emoji: "🎯",
    icon: <Target className="h-5 w-5 text-red-500" />,
    headline: "You overspent on Take-outs",
    subCopy: "₹1,950 this week (↑ ₹550). Try cooking twice next week.",
    ctaText: "Show Insights",
    ctaLink: "/insights",
    timestamp: "2 hours ago",
    isRead: false,
  },
  {
    id: "2",
    emoji: "💡",
    icon: <Lightbulb className="h-5 w-5 text-yellow-500" />,
    headline: "Great job on your Emergency Fund!",
    subCopy: "You're 80% closer to your goal. Keep it up!",
    ctaText: "View Goals",
    ctaLink: "/goals",
    timestamp: "1 day ago",
    isRead: false,
  },
  {
    id: "3",
    emoji: "🛒",
    icon: <ShoppingCart className="h-5 w-5 text-purple-500" />,
    headline: "Shopping spree alert",
    subCopy: "₹3,200 spent on online shopping this month (↑ ₹800).",
    ctaText: "Show Insights",
    ctaLink: "/insights",
    timestamp: "3 days ago",
    isRead: true,
  },
  {
    id: "4",
    emoji: "📈",
    icon: <TrendingUp className="h-5 w-5 text-green-500" />,
    headline: "Investment portfolio is up!",
    subCopy: "Your investments gained ₹12,500 this month.",
    ctaText: "View Dashboard",
    ctaLink: "/dashboard",
    timestamp: "1 week ago",
    isRead: true,
  },
]

interface NotificationPopupProps {
  isOpen: boolean
  onClose: () => void
}

export function NotificationPopup({ isOpen, onClose }: NotificationPopupProps) {
  const [notifications, setNotifications] = useState(mockNotifications)
  const unreadCount = notifications.filter((n) => !n.isRead).length

  const markAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
  }

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
  }

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
              {unreadCount > 0 && (
                <Badge variant="destructive" className="bg-[#036704] hover:bg-[#025a03]">
                  {unreadCount}
                </Badge>
              )}
            </SheetTitle>
            <Button variant="ghost" size="sm" onClick={markAllAsRead}>
              Mark all read
            </Button>
          </div>
          <SheetDescription>Stay updated with your financial insights and goals.</SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No notifications yet</p>
            </div>
          ) : (
            notifications.map((notification) => (
              <Card
                key={notification.id}
                className={`cursor-pointer transition-colors ${
                  !notification.isRead ? "border-[#036704]/20 bg-[#036704]/5" : ""
                }`}
                onClick={() => markAsRead(notification.id)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">{notification.emoji}</div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-sm font-semibold leading-tight">
                        {notification.headline}
                        {!notification.isRead && (
                          <div className="inline-block w-2 h-2 bg-[#036704] rounded-full ml-2" />
                        )}
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground mt-1">
                        {notification.timestamp}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground mb-3">{notification.subCopy}</p>
                  <Button
                    asChild
                    size="sm"
                    className="bg-[#036704] hover:bg-[#025a03] text-white"
                    onClick={(e) => {
                      e.stopPropagation()
                      onClose()
                    }}
                  >
                    <Link href={notification.ctaLink}>{notification.ctaText}</Link>
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
