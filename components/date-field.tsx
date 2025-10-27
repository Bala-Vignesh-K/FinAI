"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { format } from "date-fns"

export function DateField({
  value,
  onChange,
  className,
}: {
  value: Date
  onChange: (d: Date) => void
  className?: string
}) {
  const [isTouch, setIsTouch] = useState(false)
  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsTouch(window.matchMedia("(pointer: coarse)").matches)
    }
  }, [])

  const display = value ? format(value, "dd MMM yyyy") : "Pick a date"

  if (isTouch) {
    // Mobile: styled like other inputs + invisible native <input type="date"> on top
    return (
      <div className={cn("relative", className)}>
        <input
          type="date"
          value={format(value, "yyyy-MM-dd")}
          onChange={(e) => {
            const v = e.target.value
            if (v) onChange(new Date(v + "T00:00:00"))
          }}
          className="absolute inset-0 h-10 w-full opacity-0 cursor-pointer"
        />
        <Button
          type="button"
          variant="outline"
          className={cn("pointer-events-none h-10 w-full justify-start text-left font-normal border-[#bbbda0]")}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {display}
        </Button>
      </div>
    )
  }

  // Desktop: same-sized trigger + popover calendar
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn("h-10 w-full justify-start text-left font-normal border-[#bbbda0]", className)}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {display}
        </Button>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="start" sideOffset={8} collisionPadding={16} className="z-[1000] w-auto p-0">
        <Calendar
          mode="single"
          selected={value}
          onSelect={(d) => d && onChange(d)}
          captionLayout="buttons"
          initialFocus
        />
      </PopoverContent>
    </Popover>
  )
}
