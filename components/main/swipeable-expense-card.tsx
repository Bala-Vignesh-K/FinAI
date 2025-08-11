"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Edit, Trash2, Users } from "lucide-react"

interface GroupExpense {
  id: string
  description: string
  total_amount: number
  paid_by: string
  paid_by_name: string
  expense_date: string
  participants_count: number
  created_at: string
  original_expense_id: string | null
}

interface SwipeableExpenseCardProps {
  expense: GroupExpense
  onEdit: () => void
  onDelete: () => void
}

export function SwipeableExpenseCard({ expense, onEdit, onDelete }: SwipeableExpenseCardProps) {
  const [translateX, setTranslateX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [startX, setStartX] = useState(0)
  const cardRef = useRef<HTMLDivElement>(null)

  const SWIPE_THRESHOLD = 50
  const MAX_SWIPE = -100

  const handleStart = (clientX: number) => {
    setIsDragging(true)
    setStartX(clientX - translateX)
  }

  const handleMove = (clientX: number) => {
    if (!isDragging) return

    const newTranslateX = clientX - startX
    // Only allow swiping left (negative values)
    if (newTranslateX <= 0) {
      setTranslateX(Math.max(newTranslateX, MAX_SWIPE))
    }
  }

  const handleEnd = () => {
    if (!isDragging) return
    setIsDragging(false)

    // Snap to positions
    if (translateX < -SWIPE_THRESHOLD) {
      setTranslateX(MAX_SWIPE) // Fully swiped
    } else {
      setTranslateX(0) // Back to normal
    }
  }

  // Mouse events
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    handleStart(e.clientX)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    handleMove(e.clientX)
  }

  const handleMouseUp = () => {
    handleEnd()
  }

  // Touch events
  const handleTouchStart = (e: React.TouchEvent) => {
    handleStart(e.touches[0].clientX)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    handleMove(e.touches[0].clientX)
  }

  const handleTouchEnd = () => {
    handleEnd()
  }

  // Global mouse events
  useEffect(() => {
    if (isDragging) {
      const handleGlobalMouseMove = (e: MouseEvent) => {
        handleMove(e.clientX)
      }

      const handleGlobalMouseUp = () => {
        handleEnd()
      }

      document.addEventListener("mousemove", handleGlobalMouseMove)
      document.addEventListener("mouseup", handleGlobalMouseUp)

      return () => {
        document.removeEventListener("mousemove", handleGlobalMouseMove)
        document.removeEventListener("mouseup", handleGlobalMouseUp)
      }
    }
  }, [isDragging, startX, translateX])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Action buttons (behind the card) */}
      <div className="absolute right-0 top-0 h-full flex items-center bg-muted/20 rounded-lg">
        <div className="flex items-center gap-2 px-4">
          <Button size="sm" variant="outline" onClick={onEdit} className="bg-blue-500 hover:bg-blue-600 text-white">
            <Edit className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" onClick={onDelete} className="bg-red-500 hover:bg-red-600 text-white">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main card */}
      <Card
        ref={cardRef}
        className={`relative bg-background border transition-transform ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{
          transform: `translateX(${translateX}px)`,
          transition: isDragging ? "none" : "transform 0.2s ease-out",
        }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                  <Users className="h-5 w-5 text-purple-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-foreground">{expense.description}</h3>
                  <p className="text-sm text-muted-foreground">
                    Paid by {expense.paid_by_name} • {expense.participants_count} people
                  </p>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="font-semibold text-lg">₹{expense.total_amount}</p>
              <p className="text-xs text-muted-foreground">{formatDate(expense.expense_date)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
