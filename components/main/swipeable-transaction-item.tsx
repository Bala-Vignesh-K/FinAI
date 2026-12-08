"use client"

import { motion } from "framer-motion"
import {
  Edit,
  Trash2,
  Utensils,
  ShoppingCart,
  ShoppingBag,
  Car,
  Gamepad2,
  Zap,
  Heart,
  GraduationCap,
  Baby,
  Repeat,
  Receipt,
  TrendingUp,
  Gift,
  Banknote,
  ArrowRightLeft,
  PawPrint,
  Package,
  CreditCard,
  Wallet,
  MoreHorizontal,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import type { Expense } from "@/app/(main)/expenses/page"
import { formatCurrencyAmount } from "@/lib/currency-options"
import { TransactionDetailDialog } from "./transaction-detail-dialog"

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

const CATEGORY_ICONS: Record<string, any> = {
  "Food & Dining": Utensils,
  Groceries: ShoppingCart,
  Shopping: ShoppingBag,
  Transport: Car,
  Entertainment: Gamepad2,
  Utilities: Zap,
  "Health & Medical": Heart,
  Education: GraduationCap,
  "Kids & Baby": Baby,
  Subscriptions: Repeat,
  "Bills & Dues": Receipt,
  Investments: TrendingUp,
  "Gifts & Donations": Gift,
  Income: Banknote,
  Transfer: ArrowRightLeft,
  Pets: PawPrint,
  Supplies: Package,
  "Credit Repayment": CreditCard,
  "Cash Withdrawal": Wallet,
  Others: MoreHorizontal,
}

interface SwipeableTransactionItemProps {
  transaction: {
    id: string
    category: string
    spend_category: string
    amount: number
    currency?: string
    direction: string
    account_last4?: string | null
    card_last4?: string | null
    date: string
    is_manual_entry?: boolean
    description?: string | null
  }
  onEdit: (transaction: any) => void
  onDelete: (id: string) => void
}

export function SwipeableTransactionItem({ transaction, onEdit, onDelete }: SwipeableTransactionItemProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [openDetail, setOpenDetail] = useState(false)

  const formatTransactionDate = (dateString: string) => {
    const transactionDate = new Date(dateString)
    const now = new Date()
    const diffInDays = Math.floor((now.getTime() - transactionDate.getTime()) / (1000 * 60 * 60 * 24))

    if (diffInDays === 0) return "Today"
    if (diffInDays === 1) return "Yesterday"
    if (diffInDays < 7) return `${diffInDays} days ago`
    return transactionDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: transactionDate.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    })
  }

  const getAccountInfo = () => {
    if (transaction.is_manual_entry) return "Manual Entry"
    if (transaction.account_last4) return `Account •••• ${transaction.account_last4}`
    if (transaction.card_last4) return `Card •••• ${transaction.card_last4}`
    return "Account Unknown"
  }

  const isCredit = transaction.direction?.toLowerCase() === "credit"
  const IconComponent = CATEGORY_ICONS[transaction.spend_category] || MoreHorizontal

  const handleDragEnd = (event: any, info: any) => {
    const threshold = -40 // Lower threshold for quicker response
    if (info.offset.x < threshold) {
      setIsOpen(true)
    } else {
      setIsOpen(false)
    }
  }

  return (
    <>
      <div className="relative overflow-hidden rounded-lg">
        {/* Hidden action background (not visible until dragged) */}
        <div className="absolute inset-0 flex items-center justify-end bg-red-600/80 rounded-lg opacity-0 pointer-events-none" />

        {/* The actual action buttons layer */}
        <div className="absolute inset-0 flex items-center justify-end rounded-lg">
          <div className="flex items-center space-x-2 pr-3">
            <Button
              size="sm"
              variant="secondary"
              className="bg-blue-500 hover:bg-blue-600 text-white"
              onClick={() => onEdit(transaction)}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="bg-red-500 hover:bg-red-600 text-white"
              onClick={() => onDelete(transaction.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Main transaction card */}
        <motion.div
          className="relative bg-[#e7e8da] dark:bg-[#0A0A0A] hover:bg-[#e7e8da]/80 dark:hover:bg-[#0A0A0A]/80 transition-all duration-300 rounded-lg p-4 cursor-pointer"
          drag="x"
          dragConstraints={{ left: -100, right: 0 }}
          dragElastic={0}
          animate={{ x: isOpen ? -100 : 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 35 }}
          onDragEnd={handleDragEnd}
          onClick={() => setOpenDetail(true)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-background rounded-lg shadow-sm flex items-center justify-center">
                <IconComponent
                  className="w-4 h-4"
                  style={{ color: CATEGORY_COLORS[transaction.spend_category] || CATEGORY_COLORS["Others"] }}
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
              <p className={`font-bold text-sm ${isCredit ? "text-green-500" : "text-red-500"}`}>
                {formatCurrencyAmount(transaction.amount, transaction.currency || "INR")}
              </p>
              <p className="text-xs text-muted-foreground">{formatTransactionDate(transaction.date)}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Detail dialog with Split Expense button */}
      <TransactionDetailDialog
        isOpen={openDetail}
        onClose={() => setOpenDetail(false)}
        transaction={transaction as Expense}
      />
    </>
  )
}
