"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Edit, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"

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
  onEdit: (expense: GroupExpense) => void
  onDelete: (expense: GroupExpense) => void
}

export function SwipeableExpenseCard({ expense, onEdit, onDelete }: SwipeableExpenseCardProps) {
  const [position, setPosition] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [startX, setStartX] = useState(0)
  const cardRef = useRef<HTMLDivElement>(null)

  const handleStart = (clientX: number) => {
    setIsDragging(true)
    setStartX(clientX - position)
  }

  const handleMove = (clientX: number) => {
    if (!isDragging) return

    const newPosition = clientX - startX
    // Only allow swiping left (negative values) and limit to -100px
    const clampedPosition = Math.max(-100, Math.min(0, newPosition))
    setPosition(clampedPosition)
  }

  const handleEnd = () => {
    if (!isDragging) return
    setIsDragging(false)

    // Snap to positions: 0 (normal) or -100 (fully swiped)
    if (position < -50) {
      setPosition(-100)
    } else {
      setPosition(0)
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

  // Add global mouse move and up listeners when dragging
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
  }, [isDragging, startX, position])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  return (
    <div className="relative overflow-hidden">
      {/* Action buttons (behind the card) */}
      <div className="absolute right-0 top-0 h-full flex items-center gap-2 pr-4">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onEdit(expense)}
          className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
        >
          <Edit className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onDelete(expense)}
          className="bg-red-600 hover:bg-red-700 text-white border-red-600"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Main card */}
      <Card
        ref={cardRef}
        className={cn(
          "p-4 cursor-grab transition-transform duration-200 ease-out bg-background border border-gray-800",
          isDragging && "cursor-grabbing duration-0",
        )}
        style={{
          transform: `translateX(${position}px)`,
        }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center text-white font-medium">
              {expense.description.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="font-medium text-foreground">{expense.description}</h3>
              <p className="text-sm text-muted-foreground">
                Paid by {expense.paid_by_name} • {expense.participants_count} people
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-semibold text-foreground">₹{expense.total_amount}</p>
            <p className="text-xs text-muted-foreground">{formatDate(expense.expense_date)}</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
