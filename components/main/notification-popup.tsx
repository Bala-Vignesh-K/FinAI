"use client"

import { Bell } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

export function NotificationPopup() {
  const markAllAsRead = () => {
    alert("Mark all as read")
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon">
          <Bell className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="h-[85vh] flex flex-col p-4 [&>button]:h-8 [&>button]:w-8 [&>button]:top-4 [&>button]:right-4"
      >
        <SheetHeader className="pb-4">
          <div className="flex items-center justify-between pr-8">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              <SheetTitle className="text-lg">Notifications</SheetTitle>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
              onClick={markAllAsRead}
            >
              Mark all read
            </Button>
          </div>
          <SheetDescription className="text-left">
            Stay updated with your financial insights and goals.
          </SheetDescription>
        </SheetHeader>
        {/* Rest of the content here */}
      </SheetContent>
    </Sheet>
  )
}
