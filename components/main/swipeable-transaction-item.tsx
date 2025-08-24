"use client"

import { motion } from "framer-motion"
import { Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"

// Category colors from insights page
const CATEGORY_COLORS: Record<string, string> = {
  "Food & Dining": "#f97316",
  Groceries: "#fb923c",
  Shopping: "#3b82f6",
  Transport: "#22c55e",
  Entertainment: "#a855f7",
  Utilities: "#6366f1",
  "Health & Medical": "#ec4899",
  Education: "#10b981",
  "Kids & Baby": "#f472b6",
  Subscriptions: "#8b5cf6",
  "Bills & Dues": "#ef4444",
  Investments: "#0ea5e9",
  "Gifts & Donations": "#d946ef",
  Income: "#14b8a6",
  Transfer: "#f59e0b",
  Pets: "#84cc16",
  Supplies: "#06b6d4",
  "Credit Repayment": "#6b21a8",
  "Cash Withdrawal": "#92400e",
  Others: "#78716c",
}

interface SwipeableTransactionItemProps {
  transaction: {
    id: string
    category: string
    spend_category: string
    amount: number
    direction: "debit" | "credit"
    account_last4?: string
    card_last4?: string
    date: string
    is_manual_entry?: boolean
  }
  onEdit: (transaction: any) => void
  onDelete: (id: string) => void
}

export function SwipeableTransactionItem({ transaction, onEdit, onDelete }: SwipeableTransactionItemProps) {
  const formatTransactionDate = (dateString: string) => {
    const transactionDate = new Date(dateString)
    const now = new Date()
    const diffInDays = Math.floor((now.getTime() - transactionDate.getTime()) / (1000 * 60 * 60 * 24))

    if (diffInDays === 0) {
      return "Today"
    } else if (diffInDays === 1) {
      return "Yesterday"
    } else if (diffInDays < 7) {
      return `${diffInDays} days ago`
    } else {
      return transactionDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: transactionDate.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
      })
    }
  }

  const getAccountInfo = () => {
    if (transaction.is_manual_entry) {
      return "Manual Entry"
    }
    if (transaction.account_last4) {
      return `Account •••• ${transaction.account_last4}`
    } else if (transaction.card_last4) {
      return `Card •••• ${transaction.card_last4}`
    }
    return "Account Unknown"
  }

  const isCreditTransaction = (direction: string): boolean => direction?.toLowerCase() === "credit"

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Background action buttons */}
      <div className="absolute inset-0 flex items-center justify-end bg-red-500 rounded-lg">
        <div className="flex items-center space-x-2 pr-4">
          <Button
            size="sm"
            variant="ghost"
            className="text-white hover:bg-white/20"
            onClick={() => onEdit(transaction)}
          >
            <Edit className="h-5 w-5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-white hover:bg-white/20"
            onClick={() => onDelete(transaction.id)}
          >
            <Trash2 className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Main transaction item */}
      <motion.div
        className="relative bg-card hover:bg-accent transition-colors rounded-lg p-4 cursor-pointer"
        drag="x"
        dragConstraints={{ left: -100, right: 0 }}
        dragElastic={0.1}
        whileDrag={{ scale: 0.95 }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-background rounded-lg shadow-sm">
              <div
                className="w-3 h-3 rounded-full"
                style={{
                  backgroundColor: CATEGORY_COLORS[transaction.spend_category] || CATEGORY_COLORS["Others"],
                }}
              />
            </div>
            <div>
              <p className="font-semibold text-sm text-foreground">{transaction.category}</p>
              <p
                className="text-xs font-medium"
                style={{ color: CATEGORY_COLORS[transaction.spend_category] || CATEGORY_COLORS["Others"] }}
              >
                {transaction.spend_category}
              </p>
              <p className="text-xs text-muted-foreground">{getAccountInfo()}</p>
            </div>
          </div>
          <div className="text-right">
            <p
              className={`font-bold text-sm ${isCreditTransaction(transaction.direction) ? "text-green-500" : "text-red-500"}`}
            >
              ₹{transaction.amount.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-muted-foreground">{formatTransactionDate(transaction.date)}</p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
