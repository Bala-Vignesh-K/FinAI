"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { ArrowDownCircle, ArrowUpCircle, Filter, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface Transaction {
  id: string
  category: string
  amount: number
  direction: "debit" | "credit"
  account_last4?: string
  card_last4?: string
  date: string
}

interface BankAccount {
  id: string
  bank_name: string
  account_type: "bank_account" | "debit_card" | "credit_card"
  account_number_last4?: string
  credit_card_last4?: string
  debit_card_last4?: string
}

interface AllTransactionsPopupProps {
  isOpen: boolean
  onClose: () => void
  userId: string | null
}

export function AllTransactionsPopup({ isOpen, onClose, userId }: AllTransactionsPopupProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedAccount, setSelectedAccount] = useState<string>("all")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedDirection, setSelectedDirection] = useState<string>("all")
  const supabase = createClient()

  // Fetch bank accounts for filter options
  useEffect(() => {
    const fetchBankAccounts = async () => {
      if (!userId) return

      try {
        const { data, error } = await supabase
          .from("bank_accounts")
          .select("id, bank_name, account_type, account_number_last4, credit_card_last4, debit_card_last4")
          .eq("user_id", userId)

        if (error) throw error
        setBankAccounts(data || [])
      } catch (error) {
        console.error("Error fetching bank accounts:", error)
      }
    }

    if (isOpen && userId) {
      fetchBankAccounts()
    }
  }, [isOpen, userId, supabase])

  const fetchTransactions = async () => {
    if (!userId) return

    setLoading(true)
    try {
      const query = supabase
        .from("expenses")
        .select("id, category, amount, direction, account_last4, card_last4, date")
        .eq("user_id", userId)
        .order("date", { ascending: false })

      const { data, error } = await query

      if (error) throw error
      setTransactions(data || [])
    } catch (error) {
      console.error("Error fetching transactions:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen && userId) {
      fetchTransactions()
    }
  }, [isOpen, userId])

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

  const getAccountInfo = (transaction: Transaction) => {
    if (transaction.account_last4) {
      return `Account •••• ${transaction.account_last4}`
    } else if (transaction.card_last4) {
      return `Card •••• ${transaction.card_last4}`
    }
    return ""
  }

  // Generate account options from bank accounts
  const accountOptions = [
    { label: "All Accounts", value: "all" },
    ...bankAccounts.map((account) => {
      let accountNumber = ""
      let accountTypeLabel = ""

      if (account.account_type === "bank_account") {
        accountNumber = account.account_number_last4 || ""
        accountTypeLabel = "Account"
      } else if (account.account_type === "debit_card") {
        accountNumber = account.debit_card_last4 || ""
        accountTypeLabel = "Debit Card"
      } else if (account.account_type === "credit_card") {
        accountNumber = account.credit_card_last4 || ""
        accountTypeLabel = "Credit Card"
      }

      return {
        label: `${account.bank_name} ${accountTypeLabel} ****${accountNumber}`,
        value: `****${accountNumber}`,
      }
    }),
  ]

  const categoryOptions = ["all", ...Array.from(new Set(transactions.map((t) => t.category))).sort()]

  const filteredTransactions = transactions.filter((transaction) => {
    const matchesAccount =
      selectedAccount === "all" ||
      transaction.account_last4?.includes(selectedAccount.replace("****", "")) ||
      transaction.card_last4?.includes(selectedAccount.replace("****", ""))

    const matchesCategory = selectedCategory === "all" || transaction.category === selectedCategory

    const matchesDirection = selectedDirection === "all" || transaction.direction === selectedDirection

    return matchesAccount && matchesCategory && matchesDirection
  })

  const clearFilters = () => {
    setSelectedAccount("all")
    setSelectedCategory("all")
    setSelectedDirection("all")
  }

  const hasActiveFilters = selectedAccount !== "all" || selectedCategory !== "all" || selectedDirection !== "all"

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-4 pb-2 border-b">
          <DialogTitle className="text-lg font-semibold">All Transactions</DialogTitle>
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
            <Select value={selectedAccount} onValueChange={setSelectedAccount}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="All Accounts" />
              </SelectTrigger>
              <SelectContent>
                {accountOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categoryOptions.slice(1).map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedDirection} onValueChange={setSelectedDirection}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="debit">Debit</SelectItem>
                <SelectItem value="credit">Credit</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilters && (
            <div className="flex flex-wrap gap-1">
              {selectedAccount !== "all" && (
                <Badge variant="secondary" className="text-xs">
                  {accountOptions.find((opt) => opt.value === selectedAccount)?.label}
                  <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setSelectedAccount("all")} />
                </Badge>
              )}
              {selectedCategory !== "all" && (
                <Badge variant="secondary" className="text-xs">
                  {selectedCategory}
                  <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setSelectedCategory("all")} />
                </Badge>
              )}
              {selectedDirection !== "all" && (
                <Badge variant="secondary" className="text-xs">
                  {selectedDirection}
                  <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setSelectedDirection("all")} />
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Transactions List */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredTransactions.length > 0 ? (
            <div className="space-y-2">
              {filteredTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-background rounded-lg shadow-sm">
                      {transaction.direction.toUpperCase() === "CREDIT" ? (
                        <ArrowUpCircle className="h-4 w-4 text-green-400" />
                      ) : (
                        <ArrowDownCircle className="h-4 w-4 text-red-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{transaction.category}</p>
                      <p className="text-xs text-muted-foreground">{getAccountInfo(transaction)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-bold text-sm ${
                        transaction.direction.toUpperCase() === "CREDIT" ? "text-green-500" : "text-red-500"
                      }`}
                    >
                      ₹{transaction.amount.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatTransactionDate(transaction.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No transactions found</p>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="mt-2">
                  Clear filters to see all transactions
                </Button>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
