"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SwipeableTransactionItem } from "./swipeable-transaction-item"
import { SplitExpenseDialog } from "./split-expense-dialog"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { X, Search, Share } from "lucide-react"

interface Transaction {
  id: string
  description: string
  amount: number
  date: string
  category: string
  type: "income" | "expense"
  manual_entry?: boolean
}

interface AllTransactionsPopupProps {
  isOpen: boolean
  onClose: () => void
  selectedMonth: string
  onTransactionUpdate: () => void
}

export function AllTransactionsPopup({
  isOpen,
  onClose,
  selectedMonth,
  onTransactionUpdate,
}: AllTransactionsPopupProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedType, setSelectedType] = useState<"all" | "income" | "expense">("all")
  const [splitDialogOpen, setSplitDialogOpen] = useState(false)
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)

  const supabase = createClient()

  useEffect(() => {
    if (isOpen && selectedMonth) {
      loadTransactions()
    }
  }, [isOpen, selectedMonth])

  useEffect(() => {
    filterTransactions()
  }, [transactions, searchTerm, selectedCategory, selectedType])

  const getMonthName = (monthString: string) => {
    if (!monthString || typeof monthString !== "string") {
      return "Unknown Month"
    }

    const parts = monthString.split("-")
    if (parts.length !== 2) {
      return "Unknown Month"
    }

    const [year, month] = parts
    const date = new Date(Number.parseInt(year), Number.parseInt(month) - 1)
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" })
  }

  const loadTransactions = async () => {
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

      const [year, month] = selectedMonth.split("-")
      const startDate = `${year}-${month.padStart(2, "0")}-01`
      const endDate = `${year}-${month.padStart(2, "0")}-31`

      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .gte("date", startDate)
        .lte("date", endDate)
        .order("date", { ascending: false })

      if (error) {
        console.error("Error loading transactions:", error)
        toast.error("Failed to load transactions")
        return
      }

      setTransactions(data || [])
    } catch (error) {
      console.error("Error loading transactions:", error)
      toast.error("Failed to load transactions")
    } finally {
      setLoading(false)
    }
  }

  const filterTransactions = () => {
    let filtered = transactions

    if (searchTerm) {
      filtered = filtered.filter(
        (transaction) =>
          transaction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          transaction.category.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    if (selectedCategory !== "all") {
      filtered = filtered.filter((transaction) => transaction.category === selectedCategory)
    }

    if (selectedType !== "all") {
      filtered = filtered.filter((transaction) => transaction.type === selectedType)
    }

    setFilteredTransactions(filtered)
  }

  const getUniqueCategories = () => {
    const categories = [...new Set(transactions.map((t) => t.category))]
    return categories.sort()
  }

  const handleSplitTransaction = (transaction: Transaction) => {
    if (transaction.type === "expense") {
      setSelectedTransaction(transaction)
      setSplitDialogOpen(true)
    } else {
      toast.error("Only expense transactions can be split")
    }
  }

  const handleSplitCreated = () => {
    toast.success("Split created successfully!")
    setSplitDialogOpen(false)
    setSelectedTransaction(null)
  }

  const incomeTransactions = filteredTransactions.filter((t) => t.type === "income")
  const expenseTransactions = filteredTransactions.filter((t) => t.type === "expense")

  const totalIncome = incomeTransactions.reduce((sum, t) => sum + t.amount, 0)
  const totalExpenses = expenseTransactions.reduce((sum, t) => sum + t.amount, 0)

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0">
          <DialogHeader className="p-6 pb-0">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-semibold">
                All Transactions - {getMonthName(selectedMonth)}
              </DialogTitle>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>

          <div className="p-6 pt-4">
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search transactions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 border rounded-md text-sm"
                >
                  <option value="all">All Categories</option>
                  {getUniqueCategories().map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value as "all" | "income" | "expense")}
                  className="px-3 py-2 border rounded-md text-sm"
                >
                  <option value="all">All Types</option>
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
              </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-green-600 font-medium">Total Income</p>
                <p className="text-lg font-bold text-green-700">₹{totalIncome.toFixed(2)}</p>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <p className="text-sm text-red-600 font-medium">Total Expenses</p>
                <p className="text-lg font-bold text-red-700">₹{totalExpenses.toFixed(2)}</p>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-600 font-medium">Net Amount</p>
                <p
                  className={`text-lg font-bold ${totalIncome - totalExpenses >= 0 ? "text-green-700" : "text-red-700"}`}
                >
                  ₹{(totalIncome - totalExpenses).toFixed(2)}
                </p>
              </div>
            </div>

            {/* Transactions */}
            <Tabs defaultValue="all" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="all">All ({filteredTransactions.length})</TabsTrigger>
                <TabsTrigger value="income">Income ({incomeTransactions.length})</TabsTrigger>
                <TabsTrigger value="expense">Expenses ({expenseTransactions.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="mt-4">
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {loading ? (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">Loading transactions...</p>
                      </div>
                    ) : filteredTransactions.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">No transactions found</p>
                      </div>
                    ) : (
                      filteredTransactions.map((transaction) => (
                        <div
                          key={transaction.id}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                        >
                          <SwipeableTransactionItem
                            transaction={transaction}
                            onUpdate={onTransactionUpdate}
                            onDelete={onTransactionUpdate}
                          />
                          {transaction.type === "expense" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSplitTransaction(transaction)}
                              className="ml-2"
                            >
                              <Share className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="income" className="mt-4">
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {incomeTransactions.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">No income transactions found</p>
                      </div>
                    ) : (
                      incomeTransactions.map((transaction) => (
                        <SwipeableTransactionItem
                          key={transaction.id}
                          transaction={transaction}
                          onUpdate={onTransactionUpdate}
                          onDelete={onTransactionUpdate}
                        />
                      ))
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="expense" className="mt-4">
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {expenseTransactions.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">No expense transactions found</p>
                      </div>
                    ) : (
                      expenseTransactions.map((transaction) => (
                        <div
                          key={transaction.id}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                        >
                          <SwipeableTransactionItem
                            transaction={transaction}
                            onUpdate={onTransactionUpdate}
                            onDelete={onTransactionUpdate}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSplitTransaction(transaction)}
                            className="ml-2"
                          >
                            <Share className="h-4 w-4" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </div>
        </DialogContent>
      </Dialog>

      <SplitExpenseDialog
        isOpen={splitDialogOpen}
        onClose={() => {
          setSplitDialogOpen(false)
          setSelectedTransaction(null)
        }}
        onCreated={handleSplitCreated}
        transaction={selectedTransaction}
        selectedGroupId={null}
      />
    </>
  )
}
