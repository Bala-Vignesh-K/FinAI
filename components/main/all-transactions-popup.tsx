"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { Search, Calendar, TrendingUp, TrendingDown, Share } from "lucide-react"
import { SwipeableTransactionItem } from "./swipeable-transaction-item"
import { EditTransactionDialog } from "./edit-transaction-dialog"
import { SplitExpenseDialog } from "./split-expense-dialog"

interface Transaction {
  id: string
  description: string
  amount: number
  type: "credit" | "debit"
  category: string
  date: string
  manual_entry: boolean
}

interface AllTransactionsPopupProps {
  isOpen: boolean
  onClose: () => void
  selectedMonth: string
  onTransactionUpdated: () => void
}

export function AllTransactionsPopup({
  isOpen,
  onClose,
  selectedMonth,
  onTransactionUpdated,
}: AllTransactionsPopupProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedType, setSelectedType] = useState<"all" | "credit" | "debit">("all")
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showSplitDialog, setShowSplitDialog] = useState(false)
  const [splittingTransaction, setSplittingTransaction] = useState<Transaction | null>(null)

  const supabase = createClient()

  const loadTransactions = async () => {
    if (!selectedMonth) return

    setLoading(true)
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        toast.error("Please log in to continue")
        return
      }

      // Parse the selected month (format: "YYYY-MM")
      const [year, month] = selectedMonth.split("-")
      const startDate = new Date(Number.parseInt(year), Number.parseInt(month) - 1, 1)
      const endDate = new Date(Number.parseInt(year), Number.parseInt(month), 0)

      const { data: transactionData, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .gte("date", startDate.toISOString().split("T")[0])
        .lte("date", endDate.toISOString().split("T")[0])
        .order("date", { ascending: false })

      if (error) {
        console.error("Error loading transactions:", error)
        toast.error("Failed to load transactions")
        return
      }

      setTransactions(transactionData || [])
    } catch (error) {
      console.error("Error loading transactions:", error)
      toast.error("Failed to load transactions")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      loadTransactions()
    }
  }, [isOpen, selectedMonth])

  useEffect(() => {
    let filtered = transactions

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (transaction) =>
          transaction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          transaction.category.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Filter by category
    if (selectedCategory !== "all") {
      filtered = filtered.filter((transaction) => transaction.category === selectedCategory)
    }

    // Filter by type
    if (selectedType !== "all") {
      filtered = filtered.filter((transaction) => transaction.type === selectedType)
    }

    setFilteredTransactions(filtered)
  }, [transactions, searchTerm, selectedCategory, selectedType])

  const handleEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction)
    setShowEditDialog(true)
  }

  const handleSplitTransaction = (transaction: Transaction) => {
    // Only allow splitting debit transactions (expenses)
    if (transaction.type !== "debit") {
      toast.error("You can only split expense transactions")
      return
    }
    setSplittingTransaction(transaction)
    setShowSplitDialog(true)
  }

  const handleTransactionUpdated = () => {
    loadTransactions()
    onTransactionUpdated()
  }

  const handleSplitCreated = () => {
    setShowSplitDialog(false)
    setSplittingTransaction(null)
    toast.success("Split created successfully")
  }

  const getUniqueCategories = () => {
    const categories = [...new Set(transactions.map((t) => t.category))]
    return categories.sort()
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  }

  const getMonthName = (monthString: string) => {
    const [year, month] = monthString.split("-")
    const date = new Date(Number.parseInt(year), Number.parseInt(month) - 1)
    return date.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    })
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl mx-auto bg-background max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-money-green-500" />
              All Transactions - {getMonthName(selectedMonth)}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search and Filters */}
            <div className="flex flex-col gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search transactions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 border-money-green-200 focus:border-money-green-500"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant={selectedType === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedType("all")}
                  className={
                    selectedType === "all"
                      ? "bg-money-green-500 hover:bg-money-green-600"
                      : "border-money-green-200 hover:bg-money-green-50"
                  }
                >
                  All Types
                </Button>
                <Button
                  variant={selectedType === "credit" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedType("credit")}
                  className={
                    selectedType === "credit"
                      ? "bg-money-green-500 hover:bg-money-green-600"
                      : "border-money-green-200 hover:bg-money-green-50"
                  }
                >
                  <TrendingUp className="h-4 w-4 mr-1" />
                  Income
                </Button>
                <Button
                  variant={selectedType === "debit" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedType("debit")}
                  className={
                    selectedType === "debit"
                      ? "bg-money-green-500 hover:bg-money-green-600"
                      : "border-money-green-200 hover:bg-money-green-50"
                  }
                >
                  <TrendingDown className="h-4 w-4 mr-1" />
                  Expenses
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant={selectedCategory === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory("all")}
                  className={
                    selectedCategory === "all"
                      ? "bg-money-green-500 hover:bg-money-green-600"
                      : "border-money-green-200 hover:bg-money-green-50"
                  }
                >
                  All Categories
                </Button>
                {getUniqueCategories().map((category) => (
                  <Button
                    key={category}
                    variant={selectedCategory === category ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(category)}
                    className={
                      selectedCategory === category
                        ? "bg-money-green-500 hover:bg-money-green-600"
                        : "border-money-green-200 hover:bg-money-green-50"
                    }
                  >
                    {category}
                  </Button>
                ))}
              </div>
            </div>

            {/* Transactions List */}
            <ScrollArea className="h-[400px] w-full">
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-money-green-500" />
                </div>
              ) : filteredTransactions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No transactions found</p>
                  <p className="text-sm">Try adjusting your search or filters</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredTransactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div
                          className={`p-2 rounded-lg ${
                            transaction.type === "credit"
                              ? "bg-green-100 dark:bg-green-900"
                              : "bg-red-100 dark:bg-red-900"
                          }`}
                        >
                          {transaction.type === "credit" ? (
                            <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" />
                          ) : (
                            <TrendingDown className="h-4 w-4 text-red-600 dark:text-red-400" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">{transaction.description}</h3>
                            {transaction.manual_entry && (
                              <Badge variant="secondary" className="text-xs">
                                Manual
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>{transaction.category}</span>
                            <span>•</span>
                            <span>{formatDate(transaction.date)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p
                            className={`font-bold ${transaction.type === "credit" ? "text-green-600" : "text-red-600"}`}
                          >
                            {transaction.type === "credit" ? "+" : "-"}
                            {formatCurrency(transaction.amount)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          {transaction.type === "debit" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSplitTransaction(transaction)}
                              className="h-8 w-8 p-0 hover:bg-money-green-100 dark:hover:bg-money-green-900"
                            >
                              <Share className="h-4 w-4 text-money-green-600 dark:text-money-green-400" />
                            </Button>
                          )}
                          <SwipeableTransactionItem
                            transaction={transaction}
                            onEdit={handleEditTransaction}
                            onUpdated={handleTransactionUpdated}
                            showEditButton={true}
                            showDeleteButton={true}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      <EditTransactionDialog
        isOpen={showEditDialog}
        onClose={() => {
          setShowEditDialog(false)
          setEditingTransaction(null)
        }}
        transaction={editingTransaction}
        onUpdated={handleTransactionUpdated}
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
