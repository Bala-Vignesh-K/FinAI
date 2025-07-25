"use client"

import { motion, useMotionValue } from "framer-motion"
import { ArrowUpCircle, ArrowDownCircle, Trash2, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Expense } from "@/app/(main)/insights/page"

interface SwipeableTransactionItemProps {
  transaction: Expense
  onEdit: (transaction: Expense) => void
  onDelete: (transactionId: string) => void
}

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
  const x = useMotionValue(0)

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Hidden action buttons - positioned behind the main content */}
      <div className="absolute inset-y-0 right-0 w-32 bg-red-500 flex items-center justify-end px-4 z-0">
        <Button variant="ghost" size="icon" className="text-white hover:bg-red-600" onClick={() => onEdit(transaction)}>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="text-white hover:bg-red-600"
          onClick={() => onDelete(transaction.id)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Main transaction content - solid black background to hide action buttons */}
      <motion.div
        drag="x"
        dragConstraints={{ left: -120, right: 0 }}
        style={{ x }}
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
