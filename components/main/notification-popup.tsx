"use client"
import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetClose } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Bell, TrendingUp, Target, Lightbulb, ShoppingCart, Loader2, X } from "lucide-react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { notificationService } from "@/lib/notifications"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"

// This interface now matches the 'nudges' table structure
interface Nudge {
  id: string
  emoji: string | null
  headline: string
  sub_copy: string
  cta_text: string
  cta_link: string
  created_at: string
  is_read: boolean
  type: string
}

const NudgeIcon = ({ type }: { type: string }) => {
  switch (type) {
    case "overspending":
      return <ShoppingCart className="h-5 w-5 text-purple-500" />
    case "goal_progress":
      return <Target className="h-5 w-5 text-red-500" />
    case "savings_suggestion":
      return <Lightbulb className="h-5 w-5 text-yellow-500" />
    case "investment_update":
      return <TrendingUp className="h-5 w-5 text-green-500" />
    default:
      return <Bell className="h-5 w-5 text-gray-500" />
  }
}

const formatTimeAgo = (dateString: string) => {
  const now = new Date()
  const nudgeDate = new Date(dateString)
  const diffInSeconds = Math.floor((now.getTime() - nudgeDate.getTime()) / 1000)

  if (diffInSeconds < 60) return "just now"
  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`
  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) return `${diffInHours}h ago`
  const diffInDays = Math.floor(diffInHours / 24)
  return `${diffInDays}d ago`
}

interface NotificationPopupProps {
  isOpen: boolean
  onClose: () => void
  onNotificationRead?: () => void
  onAllNotificationsRead?: () => void
}

export function NotificationPopup({
  isOpen,
  onClose,
  onNotificationRead,
  onAllNotificationsRead,
}: NotificationPopupProps) {
  const [notifications, setNotifications] = useState<Nudge[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasRequestedPermission, setHasRequestedPermission] = useState(false)
  const supabase = createClient()

  const unreadCount = notifications.filter((n) => !n.is_read).length

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true)
    const {
      data: { user },
    } = await getCurrentUser()
    if (!user) {
      setIsLoading(false)
      return
    }

    const { data, error } = await supabase
      .from("nudges")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching notifications:", error)
    } else if (data) {
      setNotifications(data)
      if (!hasRequestedPermission) {
        const unreadNudges = data.filter((n) => !n.is_read)
        unreadNudges.slice(0, 3).forEach((nudge) => {
          setTimeout(() => {
            notificationService.showNudgeNotification(nudge)
          }, 1000) // Delay to avoid overwhelming user
        })
      }
    }
    setIsLoading(false)
  }, [supabase, hasRequestedPermission])

  useEffect(() => {
    if (isOpen && !hasRequestedPermission) {
      const requestPermission = async () => {
        const granted = await notificationService.requestPermission()
        if (granted) {
        }
        setHasRequestedPermission(true)
      }
      requestPermission()
    }
  }, [isOpen, hasRequestedPermission])

  useEffect(() => {
    if (isOpen) {
      fetchNotifications()
    }
  }, [isOpen])

  const markAsRead = async (id: string) => {
    // Optimistically update UI
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
    onNotificationRead?.()

    // Update DB
    const { error } = await supabase.from("nudges").update({ is_read: true }).eq("id", id)
    if (error) {
      console.error("Error marking notification as read:", error)
      // Revert UI on error
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: false } : n)))
    }
  }

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id)
    if (unreadIds.length === 0) return

    // Optimistically update UI
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    onAllNotificationsRead?.()

    // Update DB
    const { error } = await supabase.from("nudges").update({ is_read: true }).in("id", unreadIds)
    if (error) {
      console.error("Error marking all as read:", error)
      // Revert UI on error
      setNotifications((prev) => prev.map((n) => (unreadIds.includes(n.id) ? { ...n, is_read: false } : n)))
    }
  }

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent
        side="right"
        hideClose
        className="
          px-4 sm:px-6 pt-safe pt-12 pb-0 w-full sm:max-w-md
        "
      >
        <SheetHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              <SheetTitle>Notifications</SheetTitle>
              {unreadCount > 0 && (
                <Badge variant="destructive" className="bg-[#036704]/20 hover:bg-[#025a03]">
                  {unreadCount}
                </Badge>
              )}
            </div>

            <SheetClose asChild>
              <button
                aria-label="Close"
                className="rounded-full p-2 border border-border text-muted-foreground hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <X className="h-5 w-5" />
              </button>
            </SheetClose>
          </div>

          <div className="flex justify-between items-center mt-2">
            <SheetDescription className="flex-1">Stay updated with your financial insights and goals.</SheetDescription>
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              className="ml-2 shrink-0"
            >
              Mark all read
            </Button>
          </div>
        </SheetHeader>

        <div className="mt-6 space-y-4 max-h-[calc(100vh-120px)] overflow-y-auto pb-4">
          {isLoading ? (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No notifications yet</p>
              <p className="text-xs mt-1">We'll let you know when we have something for you.</p>
            </div>
          ) : (
            notifications.map((notification) => (
              <Card
                key={notification.id}
                className={`cursor-pointer transition-colors ${
                  !notification.is_read ? "border-[#036704]/20 bg-[#036704]/5" : ""
                }`}
                onClick={() => !notification.is_read && markAsRead(notification.id)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">{notification.emoji}</div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-sm font-semibold leading-tight">
                        {notification.headline}
                        {!notification.is_read && (
                          <div className="inline-block w-2 h-2 bg-[#036704] rounded-full ml-2" />
                        )}
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground mt-1">
                        {formatTimeAgo(notification.created_at)}
                      </CardDescription>
                    </div>
                    <NudgeIcon type={notification.type} />
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground mb-3">{notification.sub_copy}</p>
                  <Button
                    asChild
                    size="sm"
                    className="bg-[#036704] hover:bg-[#025a03] text-white"
                    onClick={(e) => {
                      e.stopPropagation()
                      onClose()
                    }}
                  >
                    <Link href={notification.cta_link}>{notification.cta_text}</Link>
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
