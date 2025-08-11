"use client"

import { useState, useRef } from "react"
import { motion, useMotionValue, useTransform, type PanInfo } from "framer-motion"
import { Edit, Trash2, Users } from "lucide-react"
import { Button } from "@/components/ui/button"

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
  const [isOpen, setIsOpen] = useState(false)
  const constraintsRef = useRef(null)
  const x = useMotionValue(0)
  const background = useTransform(x, [-100, 0], ["#ef4444", "transparent"])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const handleDragEnd = (event: any, info: PanInfo) => {
    const threshold = -50
    if (info.offset.x < threshold) {
      setIsOpen(true)
    } else {
      setIsOpen(false)
    }
  }

  const handleEdit = () => {
    onEdit(expense)
    setIsOpen(false)
  }

  const handleDelete = () => {
    onDelete(expense.id)
    setIsOpen(false)
  }

  return (
    <div className="relative overflow-hidden rounded-lg" ref={constraintsRef}>
      {/* Background with action buttons */}
      <motion.div
        className="absolute inset-0 flex items-center justify-end bg-red-500/20 rounded-lg px-4"
        style={{ background }}
      >
        <div className="flex items-center space-x-2">
          <Button
            size="sm"
            variant="secondary"
            className="bg-blue-500 hover:bg-blue-600 text-white"
            onClick={handleEdit}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="bg-red-500 hover:bg-red-600 text-white"
            onClick={handleDelete}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </motion.div>

      {/* Main expense card */}
      <motion.div
        className="relative bg-card rounded-lg p-3 cursor-pointer"
        drag="x"
        dragConstraints={{ left: isOpen ? -100 : 0, right: 0 }}
        dragElastic={0.1}
        onDragEnd={handleDragEnd}
        animate={{ x: isOpen ? -100 : 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        style={{ x }}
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
      </motion.div>
    </div>
  )
}
