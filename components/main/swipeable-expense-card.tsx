"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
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
  onEdit: (expense: GroupExpense) => void
  onDelete: (expenseId: string) => void
}

export function SwipeableExpenseCard({ expense, onEdit, onDelete }: SwipeableExpenseCardProps) {
  const [translateX, setTranslateX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [startX, setStartX] = useState(0)
  const cardRef = useRef<HTMLDivElement>(null)

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setStartX(e.clientX - translateX)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return

    const currentX = e.clientX - startX
    const maxSwipe = -100 // Maximum swipe distance

    if (currentX <= 0 && currentX >= maxSwipe) {
      setTranslateX(currentX)
    }
  }

  const handleMouseUp = () => {
    if (!isDragging) return
    setIsDragging(false)

    // Snap to positions
    if (translateX < -50) {
      setTranslateX(-100) // Fully swiped
    } else {
      setTranslateX(0) // Normal position
    }
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true)
    setStartX(e.touches[0].clientX - translateX)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return

    const currentX = e.touches[0].clientX - startX
    const maxSwipe = -100

    if (currentX <= 0 && currentX >= maxSwipe) {
      setTranslateX(currentX)
    }
  }

  const handleTouchEnd = () => {
    if (!isDragging) return
    setIsDragging(false)

    // Snap to positions
    if (translateX < -50) {
      setTranslateX(-100) // Fully swiped
    } else {
      setTranslateX(0) // Normal position
    }
  }

  // Reset position when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(event.target as Node)) {
        setTranslateX(0)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  return (
    <div className="relative overflow-hidden rounded-lg bg-muted/20">
      {/* Action buttons (behind the card) */}
      <div className="absolute right-0 top-0 h-full flex items-center gap-2 pr-4">
        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 text-blue-500 hover:text-blue-600 hover:bg-blue-500/10"
          onClick={() => onEdit(expense)}
        >
          <Edit className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-500/10"
          onClick={() => onDelete(expense.id)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Main card content */}
      <div
        ref={cardRef}
        className="relative bg-muted/20 p-3 cursor-grab active:cursor-grabbing transition-transform duration-200 ease-out"
        style={{ transform: `translateX(${translateX}px)` }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Users className="h-4 w-4 text-purple-500" />
            </div>
            <div>
              <p className="font-medium text-sm">{expense.description}</p>
              <p className="text-xs text-muted-foreground">
                Paid by {expense.paid_by_name} • {expense.participants_count} people
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-bold text-sm">₹{expense.total_amount.toLocaleString("en-IN")}</p>
            <p className="text-xs text-muted-foreground">{formatDate(expense.expense_date)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
