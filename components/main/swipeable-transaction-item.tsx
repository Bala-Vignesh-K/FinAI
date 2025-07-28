"use client"

import { motion } from "framer-motion"
import { ArrowUpCircle, ArrowDownCircle, Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface SwipeableTransactionItemProps {
  transaction: {
    id: string
    category: string
    amount: number
    direction: "debit" | "credit"
    account_last4?: string
    card_last4?: string
    created_at: string
  }
  onEdit: (transaction: any) => void
  onDelete: (id: string) => void
}

export function SwipeableTransactionItem({ transaction, onEdit, onDelete }: SwipeableTransactionItemProps) {
  const formatTimeAgo = (dateString: string) => {
    const now = new Date()
    const transactionDate = new Date(dateString)
    const diffInMinutes = Math.floor((now.getTime() - transactionDate.getTime()) / (1000 * 60))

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

  const getAccountInfo = () => {
    if (transaction.account_last4) {
      return `Account •••• ${transaction.account_last4}`
    } else if (transaction.card_last4) {
      return `Card •••• ${transaction.card_last4}`
    }
    return "Account Unknown"
  }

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
              {transaction.direction.toUpperCase() === "CREDIT" ? (
                <ArrowUpCircle className="h-4 w-4 text-green-400" />
              ) : (
                <ArrowDownCircle className="h-4 w-4 text-red-400" />
              )}
            </div>
            <div>
              <p className="font-semibold text-sm text-foreground">{transaction.category}</p>
              <p className="text-xs text-muted-foreground">{getAccountInfo()}</p>
            </div>
          </div>
          <div className="text-right">
            <p
              className={`font-bold text-sm ${transaction.direction.toUpperCase() === "CREDIT" ? "text-green-500" : "text-red-500"}`}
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
