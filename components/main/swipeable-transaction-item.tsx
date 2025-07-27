"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Edit, Trash2, ArrowDownCircle, ArrowUpCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EditTransactionDialog } from "./edit-transaction-dialog"

interface Transaction {
  id: string
  user_id: string
  spend_category: string
  amount: number
  direction: string
  account_last4?: string | null
  card_last4?: string | null
  created_at: string
  date: string
  category: string
  is_manual_entry?: boolean
}

interface SwipeableTransactionItemProps {
  transaction: Transaction
  onEdit: () => void
  onDelete: (id: string) => void
}

export function SwipeableTransactionItem({ transaction, onEdit, onDelete }: SwipeableTransactionItemProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)

  const isCredit = transaction.direction?.toLowerCase() === "credit"

  const getAccountInfo = () => {
    if (transaction.is_manual_entry) {
      return "Manual Entry"
    }
    if (transaction.account_last4) {
      return `Account •••• ${transaction.account_last4}`
    }
    if (transaction.card_last4) {
      return `Card •••• ${transaction.card_last4}`
    }
    return "Account Unknown"
  }

  const formatTimeAgo = (dateString: string) => {
    const now = new Date()
    const expenseDate = new Date(dateString)
    const diffInMinutes = Math.floor((now.getTime() - expenseDate.getTime()) / (1000 * 60))

    if (diffInMinutes < 60) {
      return diffInMinutes <= 1 ? "just now" : `${diffInMinutes}m ago`
    }
    if (diffInMinutes < 1440) {
      return `${Math.floor(diffInMinutes / 60)}h ago`
    }
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  return (
    <>
      <motion.div
        className="relative overflow-hidden rounded-lg bg-card hover:bg-accent transition-colors"
        whileHover={{ scale: 1.02 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <motion.div
          className="flex items-center justify-between p-4"
          drag="x"
          dragConstraints={{ left: -120, right: 0 }}
          dragElastic={0.1}
          whileDrag={{ scale: 0.98 }}
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-background rounded-lg shadow-sm">
              {isCredit ? (
                <ArrowUpCircle className="h-5 w-5 text-green-400" />
              ) : (
                <ArrowDownCircle className="h-5 w-5 text-red-400" />
              )}
            </div>
            <div>
              <p className="font-semibold text-sm">{transaction.category}</p>
              <p className="text-xs text-muted-foreground">{getAccountInfo()}</p>
            </div>
          </div>
          <div className="text-right">
            <p className={`font-bold text-sm ${isCredit ? "text-green-500" : "text-red-500"}`}>
              ₹{transaction.amount.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-muted-foreground">{formatTimeAgo(transaction.created_at)}</p>
          </div>
        </motion.div>

        <motion.div
          className="absolute right-0 top-0 h-full flex items-center space-x-2 px-4 bg-red-500"
          initial={{ x: 120 }}
          animate={{ x: 120 }}
          whileHover={{ x: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-white hover:bg-white/20"
            onClick={() => setIsEditDialogOpen(true)}
          >
            <Edit className="h-5 w-5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-white hover:bg-white/20"
            onClick={() => onDelete(transaction.id)}
          >
            <Trash2 className="h-5 w-5" />
          </Button>
        </motion.div>
      </motion.div>

      <EditTransactionDialog
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        transaction={transaction}
        onSave={onEdit}
      />
    </>
  )
}
