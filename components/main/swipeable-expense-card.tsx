"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Edit, Trash2 } from "lucide-react"

interface SwipeableExpenseCardProps {
  expense: {
    id: string
    description: string
    total_amount: number
    paid_by_name: string | null
    expense_date: string
    participant_count: number
  }
  onEdit: (expense: any) => void
  onDelete: (expenseId: string) => void
}

export function SwipeableExpenseCard({ expense, onEdit, onDelete }: SwipeableExpenseCardProps) {
  const [translateX, setTranslateX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [startX, setStartX] = useState(0)
  const cardRef = useRef<HTMLDivElement>(null)

  const handleStart = (clientX: number) => {
    setIsDragging(true)
    setStartX(clientX)
  }

  const handleMove = (clientX: number) => {
    if (!isDragging) return

    const deltaX = clientX - startX
    const newTranslateX = Math.max(-100, Math.min(0, deltaX))
    setTranslateX(newTranslateX)
  }

  const handleEnd = () => {
    if (!isDragging) return
    setIsDragging(false)

    // Snap to positions
    if (translateX < -50) {
      setTranslateX(-100) // Fully swiped left
    } else {
      setTranslateX(0) // Normal position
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
  }, [isDragging, startX])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
  }

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Action buttons (behind the card) */}
      <div className="absolute right-0 top-0 h-full flex items-center bg-red-500/10 rounded-lg">
        <div className="flex items-center gap-2 px-4">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onEdit(expense)}
            className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-100"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onDelete(expense.id)}
            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main card */}
      <Card
        ref={cardRef}
        className="relative bg-background border-border cursor-grab active:cursor-grabbing transition-transform duration-200 ease-out"
        style={{ transform: `translateX(${translateX}px)` }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                  <span className="text-sm font-medium text-purple-600">
                    {expense.description.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <h3 className="font-medium text-sm">{expense.description}</h3>
                  <p className="text-xs text-muted-foreground">
                    Paid by {expense.paid_by_name || "—"} • {expense.participant_count} people
                  </p>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="font-semibold text-sm">₹{expense.total_amount.toLocaleString("en-IN")}</p>
              <p className="text-xs text-muted-foreground">{formatDate(expense.expense_date)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
