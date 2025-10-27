"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Card } from "@/components/ui/card"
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
  settled_participants?: string[]
}

interface SwipeableExpenseCardProps {
  expense: GroupExpense
  onEdit: (expense: GroupExpense) => void
  onDelete: (expenseId: string) => void
  onClick?: () => void
}

export function SwipeableExpenseCard({ expense, onEdit, onDelete, onClick }: SwipeableExpenseCardProps) {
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
    const newTranslateX = e.clientX - startX
    setTranslateX(Math.min(0, Math.max(-100, newTranslateX)))
  }

  const handleMouseUp = () => {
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
    const newTranslateX = e.touches[0].clientX - startX
    setTranslateX(Math.min(0, Math.max(-100, newTranslateX)))
  }

  const handleTouchEnd = () => {
    setIsDragging(false)
    // Snap to positions
    if (translateX < -50) {
      setTranslateX(-100) // Fully swiped
    } else {
      setTranslateX(0) // Normal position
    }
  }

  const handleEdit = () => {
    onEdit(expense)
    setTranslateX(0) // Reset position
  }

  const handleDelete = () => {
    onDelete(expense.id)
    setTranslateX(0) // Reset position
  }

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Action buttons (behind the card) */}
      <div className="absolute right-0 top-0 h-full flex items-center bg-background">
        <Button
          size="sm"
          variant="ghost"
          className="h-full px-4 text-blue-500 hover:text-blue-600 hover:bg-blue-50"
          onClick={handleEdit}
        >
          <Edit className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-full px-4 text-red-500 hover:text-red-600 hover:bg-red-50"
          onClick={handleDelete}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Main card */}
      <Card
        ref={cardRef}
        className="relative bg-[#e7e8da] dark:bg-[#0A0A0A] border-0 dark:border dark:border-border cursor-grab active:cursor-grabbing transition-transform duration-200 ease-out"
        style={{
          transform: `translateX(${translateX}px)`,
          userSelect: "none",
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={onClick}
      >
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-money-green-100 dark:bg-money-green-900 rounded-lg">
              <Users className="h-4 w-4 text-money-green-600 dark:text-money-green-400" />
            </div>
            <div>
              <p className="font-medium text-sm">{expense.description}</p>
              <p className="text-xs text-muted-foreground">
                Paid by {expense.paid_by_name} • {expense.participants_count} people
              </p>
              {expense.settled_participants && expense.settled_participants.length > 0 && (
                <p className="text-xs text-orange-500 mt-1">Settled: {expense.settled_participants.join(", ")}</p>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="font-bold text-sm">₹{expense.total_amount.toLocaleString("en-IN")}</p>
            <p className="text-xs text-muted-foreground">{formatDate(expense.expense_date)}</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
