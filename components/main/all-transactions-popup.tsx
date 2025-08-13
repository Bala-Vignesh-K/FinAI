"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { X, Search, Plus, ArrowDownCircle, ArrowUpCircle, Edit, Trash2, Share } from "lucide-react"
import { AddTransactionDialog } from "./add-transaction-dialog"
import { EditTransactionDialog } from "./edit-transaction-dialog"
import { SplitExpenseDialog } from "./split-expense-dialog"
import type { Expense } from "@/app/(main)/insights/page"

interface AllTransactionsPopupProps {
  isOpen: boolean
  onClose: () => void
  expenses: Expense[]
  month: string
  userId: string | null
  onAddTransaction: (transaction: Partial<Expense>) => Promise<void>
  onEditTransaction: (
    transaction: Pick<Expense, "id" | "category" | "spend_category" | "account_last4">,
  ) => Promise<void>
  onDeleteTransaction: (transactionId: string) => Promise<void>
}

export function AllTransactionsPopup({
  isOpen,
  onClose,
  expenses,
  month,
  userId,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: AllTransactionsPopupProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showSplitDialog, setShowSplitDialog] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Expense | null>(null)
  const [splittingTransaction, setSplittingTransaction] = useState<Expense | null>(null)

  const supabase = createClient()

  const filteredExpenses = expenses.filter(
    (expense) =>
      expense.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      expense.spend_category.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const isDebitTransaction = (direction: string): boolean => direction?.toLowerCase() === "debit"
  const isCreditTransaction = (direction: string): boolean => direction?.toLowerCase() === "credit"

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

  const handleEditClick = (expense: Expense) => {
    setEditingTransaction(expense)
    setShowEditDialog(true)
  }

  const handleSplitClick = (expense: Expense) => {
    // Only allow splitting debit transactions (expenses)
    if (!isDebitTransaction(expense.direction)) {
      toast.error("You can only split expense transactions")
      return
    }

    setSplittingTransaction({
      id: expense.id,
      description: expense.category,
      amount: expense.amount,
      date: expense.date,
    } as any)
    setShowSplitDialog(true)
  }

  const handleDeleteClick = async (expense: Expense) => {
    if (window.confirm("Are you sure you want to delete this transaction?")) {
      await onDeleteTransaction(expense.id)
    }
  }

  const handleSplitCreated = () => {
    setShowSplitDialog(false)
    setSplittingTransaction(null)
    toast.success("Split created successfully!")
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl mx-auto bg-background max-h-[90vh]">
          <DialogHeader className="flex flex-row items-center justify-between">
            <DialogTitle>All Transactions - {month}</DialogTitle>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search and Add */}
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search transactions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button onClick={() => setShowAddDialog(true)} className="bg-money-green-500 hover:bg-money-green-600">
                <Plus className="h-4 w-4 mr-2" />
                Add Transaction
              </Button>
            </div>

            {/* Transactions List */}
            <ScrollArea className="h-[60vh]">
              <div className="space-y-3">
                {filteredExpenses.length > 0 ? (
                  filteredExpenses.map((expense) => (
                    <div
                      key={expense.id}
                      className="flex items-center justify-between p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center space-x-3 flex-1">
                        <div className="p-2 bg-background rounded-lg shadow-sm">
                          {isCreditTransaction(expense.direction) ? (
                            <ArrowUpCircle className="h-4 w-4 text-green-400" />
                          ) : (
                            <ArrowDownCircle className="h-4 w-4 text-red-400" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-sm">{expense.category}</p>
                            <Badge variant="secondary" className="text-xs">
                              {expense.spend_category}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{getAccountInfo(expense)}</p>
                        </div>
                      </div>
                      <div className="text-right flex items-center gap-3">
                        <div>
                          <p
                            className={`font-bold amount-display ${isCreditTransaction(expense.direction) ? "text-green-500" : "text-red-500"}`}
                          >
                            ₹{expense.amount.toLocaleString("en-IN")}
                          </p>
                          <p className="text-xs text-muted-foreground">{formatTransactionDate(expense.date)}</p>
                        </div>
                        <div className="flex gap-1">
                          {isDebitTransaction(expense.direction) && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleSplitClick(expense)}
                              className="h-8 w-8 text-blue-500 hover:text-blue-600 hover:bg-blue-50"
                            >
                              <Share className="h-3 w-3" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditClick(expense)}
                            className="h-8 w-8 text-orange-500 hover:text-orange-600 hover:bg-orange-50"
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteClick(expense)}
                            className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No transactions found for "{searchTerm}"</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      <AddTransactionDialog
        isOpen={showAddDialog}
        onClose={() => setShowAddDialog(false)}
        onAddTransaction={onAddTransaction}
        userId={userId}
      />

      <EditTransactionDialog
        isOpen={showEditDialog}
        onClose={() => {
          setShowEditDialog(false)
          setEditingTransaction(null)
        }}
        transaction={editingTransaction}
        onEditTransaction={onEditTransaction}
      />

      <SplitExpenseDialog
        isOpen={showSplitDialog}
        onClose={() => {
          setShowSplitDialog(false)
          setSplittingTransaction(null)
        }}
        onCreated={handleSplitCreated}
        transaction={splittingTransaction}
        selectedGroupId={null}
      />
    </>
  )
}
