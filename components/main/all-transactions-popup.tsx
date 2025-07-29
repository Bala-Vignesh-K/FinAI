"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { ArrowDownCircle, Filter, X } from "lucide-react"
import { SwipeableTransactionItem } from "./swipeable-transaction-item"
import { createClient } from "@/lib/supabase/client"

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

interface BankAccount {
  id: string
  account_type: "bank_account" | "credit_card"
  account_number_last4?: string
  credit_card_last4?: string
}

interface AllTransactionsPopupProps {
  isOpen: boolean
  onClose: () => void
  userId: string | null
}

export function AllTransactionsPopup({ isOpen, onClose, userId }: AllTransactionsPopupProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [loading, setLoading] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [accountFilter, setAccountFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const supabase = createClient()

  // Fetch bank accounts
  useEffect(() => {
    const fetchBankAccounts = async () => {
      if (!userId) return

      try {
        const { data, error } = await supabase
          .from("bank_accounts")
          .select("id, account_type, account_number_last4, credit_card_last4")
          .eq("user_id", userId)

        if (error) {
          console.error("Error fetching bank accounts:", error)
          return
        }

        setBankAccounts(data || [])
      } catch (error) {
        console.error("Error fetching bank accounts:", error)
      }
    }

    if (isOpen && userId) {
      fetchBankAccounts()
    }
  }, [isOpen, userId, supabase])

  // Fetch transactions
  useEffect(() => {
    const fetchTransactions = async () => {
      if (!userId) return

      setLoading(true)
      try {
        const { data, error } = await supabase
          .from("expenses")
          .select("id, category, amount, direction, account_last4, card_last4, date, manual_entry")
          .eq("user_id", userId)
          .order("date", { ascending: false })

        if (error) {
          console.error("Error fetching transactions:", error)
          return
        }

        setTransactions(data || [])
        setFilteredTransactions(data || [])
      } catch (error) {
        console.error("Error fetching transactions:", error)
      } finally {
        setLoading(false)
      }
    }

    if (isOpen && userId) {
      fetchTransactions()
    }
  }, [isOpen, userId, supabase])

  // Apply filters
  useEffect(() => {
    let filtered = transactions

    if (categoryFilter !== "all") {
      filtered = filtered.filter((t) => t.category === categoryFilter)
    }

    if (accountFilter !== "all") {
      filtered = filtered.filter((t) => {
        const accountInfo = getAccountInfo(t)
        return accountInfo.includes(accountFilter.split("****")[1])
      })
    }

    if (typeFilter !== "all") {
      filtered = filtered.filter((t) => t.direction.toLowerCase() === typeFilter)
    }

    setFilteredTransactions(filtered)
  }, [transactions, categoryFilter, accountFilter, typeFilter])

  const getAccountInfo = (transaction: Transaction) => {
    if (transaction.account_last4) {
      return `Account •••• ${transaction.account_last4}`
    } else if (transaction.card_last4) {
      return `Card •••• ${transaction.card_last4}`
    }
    return ""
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

  const clearFilters = () => {
    setCategoryFilter("all")
    setAccountFilter("all")
    setTypeFilter("all")
  }

  const hasActiveFilters = categoryFilter !== "all" || accountFilter !== "all" || typeFilter !== "all"

  // Get unique categories
  const categories = Array.from(new Set(transactions.map((t) => t.category))).sort()

  // Build account options from bank accounts
  const accountOptions = bankAccounts.map((account) => {
    if (account.account_type === "bank_account") {
      return `Account ****${account.account_number_last4}`
    } else {
      return `Card ****${account.credit_card_last4}`
    }
  })

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-4 pb-2 border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-semibold">All Transactions</DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        {/* Filters */}
        <div className="p-4 space-y-3 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Filters</span>
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">
                Clear all
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-8">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={accountFilter} onValueChange={setAccountFilter}>
              <SelectTrigger className="h-8">
                <SelectValue placeholder="Account" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Accounts</SelectItem>
                {accountOptions.map((account) => (
                  <SelectItem key={account} value={account}>
                    {account}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-8">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="debit">Expenses</SelectItem>
                <SelectItem value="credit">Income</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilters && (
            <div className="flex flex-wrap gap-1">
              {categoryFilter !== "all" && (
                <Badge variant="secondary" className="text-xs">
                  {categoryFilter}
                </Badge>
              )}
              {accountFilter !== "all" && (
                <Badge variant="secondary" className="text-xs">
                  {accountFilter}
                </Badge>
              )}
              {typeFilter !== "all" && (
                <Badge variant="secondary" className="text-xs">
                  {typeFilter === "debit" ? "Expenses" : "Income"}
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Transactions List */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredTransactions.length > 0 ? (
            <div className="space-y-2">
              {filteredTransactions.map((transaction) => (
                <SwipeableTransactionItem
                  key={transaction.id}
                  transaction={{
                    ...transaction,
                    created_at: transaction.date, // Map date to created_at for compatibility
                  }}
                  onEdit={() => {}}
                  onDelete={() => {}}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-full">
                  <ArrowDownCircle className="h-8 w-8 text-gray-400" />
                </div>
              </div>
              <h3 className="text-lg font-semibold mb-2">No Transactions Found</h3>
              <p className="text-sm text-muted-foreground">
                {hasActiveFilters ? "Try adjusting your filters" : "Your transactions will appear here"}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
