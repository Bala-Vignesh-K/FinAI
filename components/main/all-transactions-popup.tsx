"use client"

import { useState, useEffect } from "react"
import { X, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SwipeableTransactionItem } from "./swipeable-transaction-item"
import { AddTransactionDialog } from "./add-transaction-dialog"
import { EditTransactionDialog } from "./edit-transaction-dialog"
import { createClient } from "@/lib/supabase/client"

interface Transaction {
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

interface AllTransactionsPopupProps {
  isOpen: boolean
  onClose: () => void
  expenses: any[]
  month: string
  userId: string | null
  onAddTransaction: (transaction: any) => void
  onEditTransaction: (transaction: any) => void
  onDeleteTransaction: (id: string) => void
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
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([])
  const [accountFilter, setAccountFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)

  const supabase = createClient()

  useEffect(() => {
    if (expenses) {
      const transactions: Transaction[] = expenses.map((expense) => ({
        id: expense.id,
        category: expense.category,
        spend_category: expense.spend_category,
        amount: expense.amount,
        direction: expense.direction.toLowerCase() as "debit" | "credit",
        account_last4: expense.account_last4,
        card_last4: expense.card_last4,
        date: expense.date,
        is_manual_entry: expense.is_manual_entry,
      }))

      let filtered = transactions

      if (accountFilter !== "all") {
        if (accountFilter === "manual") {
          filtered = filtered.filter((t) => t.is_manual_entry)
        } else {
          filtered = filtered.filter(
            (t) => t.account_last4?.includes(accountFilter) || t.card_last4?.includes(accountFilter),
          )
        }
      }

      if (typeFilter !== "all") {
        filtered = filtered.filter((t) => t.direction === typeFilter)
      }

      setFilteredTransactions(filtered)
    }
  }, [expenses, accountFilter, typeFilter])

  const clearFilters = () => {
    setAccountFilter("all")
    setTypeFilter("all")
  }

  const getUniqueAccounts = () => {
    const accounts = new Set<string>()
    expenses?.forEach((expense) => {
      if (expense.account_last4) accounts.add(expense.account_last4)
      if (expense.card_last4) accounts.add(expense.card_last4)
      if (expense.is_manual_entry) accounts.add("manual")
    })
    return Array.from(accounts)
  }

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction)
    setIsEditDialogOpen(true)
  }

  const handleDelete = async (transactionId: string) => {
    onDeleteTransaction(transactionId)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background rounded-lg w-full max-w-md h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h2 className="text-lg font-semibold">All Transactions for {month}</h2>
            <p className="text-sm text-muted-foreground">
              A complete list of your activity. Swipe left on an item to edit or delete.
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="p-4 space-y-3 border-b">
          <div className="grid grid-cols-2 gap-3">
            <Select value={accountFilter} onValueChange={setAccountFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Accounts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Accounts</SelectItem>
                {getUniqueAccounts().map((account) => (
                  <SelectItem key={account} value={account}>
                    {account === "manual" ? "Manual Entry" : `•••• ${account}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="debit">Debits</SelectItem>
                <SelectItem value="credit">Credits</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button variant="outline" onClick={clearFilters} className="w-full bg-transparent">
            <X className="h-4 w-4 mr-2" />
            Clear Filters
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredTransactions.length > 0 ? (
            filteredTransactions.map((transaction) => (
              <SwipeableTransactionItem
                key={transaction.id}
                transaction={transaction}
                spendCategory={transaction.spend_category}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>No transactions found for the selected filters.</p>
            </div>
          )}
        </div>

        <div className="p-4 border-t">
          <Button onClick={() => setIsAddDialogOpen(true)} className="w-full bg-green-500 hover:bg-green-600">
            <Plus className="h-4 w-4 mr-2" />
            Add Transaction
          </Button>
        </div>
      </div>

      <AddTransactionDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onAdd={onAddTransaction}
        userId={userId}
      />

      <EditTransactionDialog
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        onEdit={onEditTransaction}
        transaction={editingTransaction}
      />
    </div>
  )
}
