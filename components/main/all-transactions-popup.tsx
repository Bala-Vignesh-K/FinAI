"use client"

import { useState, useEffect } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Filter } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { SwipeableTransactionItem } from "./swipeable-transaction-item"
import { AddTransactionDialog } from "./add-transaction-dialog"
import { EditTransactionDialog } from "./edit-transaction-dialog"

interface Transaction {
  id: string
  category: string
  amount: number
  direction: "debit" | "credit"
  account_last4?: string
  card_last4?: string
  date: string
  manual_entry?: boolean
}

interface AllTransactionsPopupProps {
  isOpen: boolean
  onClose: () => void
  onSave: () => void
}

export function AllTransactionsPopup({ isOpen, onClose, onSave }: AllTransactionsPopupProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(false)
  const [accountFilter, setAccountFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const supabase = createClient()

  const fetchTransactions = async () => {
    setLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from("expenses")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false })

      if (error) {
        console.error("Error fetching transactions:", error)
        return
      }

      setTransactions(data || [])
    } catch (error) {
      console.error("Error in fetchTransactions:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      fetchTransactions()
    }
  }, [isOpen])

  useEffect(() => {
    let filtered = transactions

    if (accountFilter !== "all") {
      filtered = filtered.filter((t) => {
        const account = t.account_last4 ? `account-${t.account_last4}` : `card-${t.card_last4}`
        return account === accountFilter
      })
    }

    if (typeFilter !== "all") {
      filtered = filtered.filter((t) => t.direction === typeFilter)
    }

    setFilteredTransactions(filtered)
  }, [transactions, accountFilter, typeFilter])

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction)
    setIsEditDialogOpen(true)
  }

  const handleDelete = async (transactionId: string) => {
    try {
      const { error } = await supabase.from("expenses").delete().eq("id", transactionId)

      if (error) {
        console.error("Error deleting transaction:", error)
        return
      }

      await fetchTransactions()
      onSave()
    } catch (error) {
      console.error("Error in handleDelete:", error)
    }
  }

  const handleAddSuccess = () => {
    setIsAddDialogOpen(false)
    fetchTransactions()
    onSave()
  }

  const handleEditSuccess = () => {
    setIsEditDialogOpen(false)
    setEditingTransaction(null)
    fetchTransactions()
    onSave()
  }

  const getUniqueAccounts = () => {
    const accounts = new Set<string>()
    transactions.forEach((t) => {
      if (t.account_last4) {
        accounts.add(`account-${t.account_last4}`)
      } else if (t.card_last4) {
        accounts.add(`card-${t.card_last4}`)
      }
    })
    return Array.from(accounts)
  }

  const formatAccountName = (account: string) => {
    if (account.startsWith("account-")) {
      return `Account ••••${account.replace("account-", "")}`
    } else if (account.startsWith("card-")) {
      return `Card ••••${account.replace("card-", "")}`
    }
    return account
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  return (
    <>
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent
          side="bottom"
          className="h-[90vh] bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800"
        >
          <SheetHeader className="pb-4 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-xl font-bold">All Transactions</SheetTitle>
              <Button
                size="sm"
                className="bg-green-500 hover:bg-green-600 text-white"
                onClick={() => setIsAddDialogOpen(true)}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
          </SheetHeader>

          <div className="flex flex-col h-full">
            {/* Filters */}
            <div className="flex gap-2 py-4 border-b border-gray-200 dark:border-gray-800">
              <Select value={accountFilter} onValueChange={setAccountFilter}>
                <SelectTrigger className="w-[180px] bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700">
                  <SelectValue placeholder="All Accounts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Accounts</SelectItem>
                  {getUniqueAccounts().map((account) => (
                    <SelectItem key={account} value={account}>
                      {formatAccountName(account)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[140px] bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="debit">Debit</SelectItem>
                  <SelectItem value="credit">Credit</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Transactions List */}
            <div className="flex-1 overflow-y-auto py-4 space-y-2">
              {loading ? (
                <div className="flex justify-center items-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : filteredTransactions.length > 0 ? (
                filteredTransactions.map((transaction) => (
                  <SwipeableTransactionItem
                    key={transaction.id}
                    transaction={{
                      ...transaction,
                      created_at: transaction.date,
                    }}
                    onEdit={() => handleEdit(transaction)}
                    onDelete={() => handleDelete(transaction.id)}
                  />
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Filter className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No transactions found</p>
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <AddTransactionDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onSuccess={handleAddSuccess}
      />

      {editingTransaction && (
        <EditTransactionDialog
          isOpen={isEditDialogOpen}
          onClose={() => setIsEditDialogOpen(false)}
          transaction={editingTransaction}
          onSuccess={handleEditSuccess}
        />
      )}
    </>
  )
}
