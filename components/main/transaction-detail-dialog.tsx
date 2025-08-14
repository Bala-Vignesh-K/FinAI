"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, CreditCard, Tag, Building2, X } from "lucide-react"
import { useState } from "react"
import { SplitExpenseDialog } from "./split-expense-dialog"
import type { Expense } from "@/app/(main)/insights/page"

interface TransactionDetailDialogProps {
  isOpen: boolean
  onClose: () => void
  transaction: Expense | null
}

export function TransactionDetailDialog({ isOpen, onClose, transaction }: TransactionDetailDialogProps) {
  const [isSplitDialogOpen, setIsSplitDialogOpen] = useState(false)

  if (!transaction) return null

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  }

  const getAccountInfo = () => {
    if (transaction.is_manual_entry) {
      return "Manual Entry"
    }
    if (transaction.account_last4) {
      return `Account •••• ${transaction.account_last4}`
    }
    if (transaction.card_last4) {
      return `Credit Card •••• ${transaction.card_last4}`
    }
    return "Account Unknown"
  }

  const isDebit = transaction.direction?.toLowerCase() === "debit"

  const handleSplitExpense = () => {
    setIsSplitDialogOpen(true)
  }

  const handleSplitDialogClose = () => {
    setIsSplitDialogOpen(false)
  }

  const handleSplitCreated = () => {
    setIsSplitDialogOpen(false)
    onClose() // Close the transaction detail dialog as well
  }

  // Create a transaction object for the split dialog with pre-filled data
  const transactionForSplit = {
    id: transaction.id,
    description: transaction.category, // Use category as description
    amount: Math.abs(transaction.amount), // Use absolute value for amount
    date: transaction.date, // Use the transaction date
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md mx-auto">
          <DialogHeader className="relative">
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="absolute -top-2 -right-2 h-8 w-8 rounded-full"
            >
              <X className="h-4 w-4" />
            </Button>
            <DialogTitle className="text-center">Transaction Details</DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Amount */}
            <div className="text-center">
              <div className={`text-3xl font-bold ${isDebit ? "text-red-500" : "text-green-500"}`}>
                {isDebit ? "-" : "+"}₹{Math.abs(transaction.amount).toLocaleString("en-IN")}
              </div>
              <Badge variant={isDebit ? "destructive" : "default"} className="mt-2">
                {isDebit ? "Debit" : "Credit"}
              </Badge>
            </div>

            {/* Details */}
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Tag className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">Category</p>
                  <p className="font-medium">{transaction.category}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Tag className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">Spend Category</p>
                  <p className="font-medium">{transaction.spend_category}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium">{formatDate(transaction.date)}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                {transaction.card_last4 ? (
                  <CreditCard className="h-5 w-5 text-muted-foreground mt-0.5" />
                ) : (
                  <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">Account</p>
                  <p className="font-medium">{getAccountInfo()}</p>
                </div>
              </div>
            </div>

            {/* Split Expense Button */}
            {isDebit && (
              <Button onClick={handleSplitExpense} className="w-full bg-purple-600 hover:bg-purple-700 text-white">
                Split Expense
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <SplitExpenseDialog
        isOpen={isSplitDialogOpen}
        onClose={handleSplitDialogClose}
        onCreated={handleSplitCreated}
        transaction={transactionForSplit}
        selectedGroupId={null}
      />
    </>
  )
}
