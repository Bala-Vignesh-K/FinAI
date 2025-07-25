"use client"

import { motion, type PanInfo } from "framer-motion"
import { ArrowUpCircle, ArrowDownCircle, Trash2, Pencil } from "lucide-react"
import { useState } from "react"
import type { Expense } from "@/app/(main)/insights/page"

interface SwipeableTransactionItemProps {
  transaction: Expense
  onEdit: (transaction: Expense) => void
  onDelete: (transactionId: string) => void
}

const ACTION_WIDTH = 120 // Width of the actions container in pixels

const isCreditTransaction = (direction: string): boolean => {
  return direction?.toLowerCase() === "credit"
}

const formatTimeAgo = (dateString: string) => {
  const now = new Date()
  const expenseDate = new Date(dateString)
  const diffInMinutes = Math.floor((now.getTime() - expenseDate.getTime()) / (1000 * 60))

  if (diffInMinutes < 60) {
    return diffInMinutes <= 1 ? "just now" : `${diffInMinutes}m ago`
  } else if (diffInMinutes < 1440) {
    const hours = Math.floor(diffInMinutes / 60)
    return `${hours}h ago`
  } else {
    const days = Math.floor(diffInMinutes / 1440)
    return `${days}d ago`
  }
}

const getAccountInfo = (expense: Expense) => {
  if (expense.is_manual_entry) {
    return "Manual Entry"
  }
  if (expense.account_last4) {
    return `Account •••• ${expense.account_last4}`
  }
  if (expense.card_last4) {
    return `Card •••• ${expense.card_last4}`
  }
  return "Account Unknown"
}

export function SwipeableTransactionItem({ transaction, onEdit, onDelete }: SwipeableTransactionItemProps) {
  const [isOpen, setIsOpen] = useState(false)

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const { offset } = info

    // Determine if we should snap to open or closed position
    if (offset.x < -ACTION_WIDTH / 2) {
      setIsOpen(true)
    } else {
      setIsOpen(false)
    }
  }

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Hidden action buttons - positioned behind the main content */}
      <div className="absolute inset-y-0 right-0 w-32 flex items-center justify-end px-4 z-0">
        <button
          onClick={() => {
            onEdit(transaction)
            setIsOpen(false)
          }}
          className="flex flex-col items-center justify-center p-2"
        >
          <Pencil className="h-4 w-4 text-gray-500" />
        </button>
        <button
          onClick={() => {
            onDelete(transaction.id)
            setIsOpen(false)
          }}
          className="flex flex-col items-center justify-center p-2"
        >
          <Trash2 className="h-4 w-4 text-red-500" />
        </button>
      </div>

      {/* Main transaction content - solid black background to hide action buttons */}
      <motion.div
        drag="x"
        dragConstraints={{ left: -ACTION_WIDTH, right: 0 }}
        dragElastic={0}
        onDragEnd={handleDragEnd}
        animate={{ x: isOpen ? -ACTION_WIDTH : 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="relative z-10 w-full bg-black hover:bg-gray-900 transition-colors"
      >
        <div className="flex items-center justify-between p-3 rounded-lg cursor-grab active:cursor-grabbing">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-background rounded-lg shadow-sm">
              {isCreditTransaction(transaction.direction) ? (
                <ArrowUpCircle className="h-4 w-4 text-green-400" />
              ) : (
                <ArrowDownCircle className="h-4 w-4 text-red-400" />
              )}
            </div>
            <div>
              <p className="font-semibold text-sm">{transaction.category}</p>
              <p className="text-xs text-muted-foreground">{transaction.spend_category}</p>
              <p className="text-xs text-muted-foreground">{getAccountInfo(transaction)}</p>
            </div>
          </div>
          <div className="text-right">
            <p
              className={`font-bold amount-display ${
                isCreditTransaction(transaction.direction) ? "text-green-500" : "text-red-500"
              }`}
            >
              ₹{transaction.amount.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-muted-foreground">{formatTimeAgo(transaction.created_at)}</p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
