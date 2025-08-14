"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SplitExpenseDialog } from "./split-expense-dialog"
import { AddTransactionDialog } from "./add-transaction-dialog"
import { EditTransactionDialog } from "./edit-transaction-dialog"
import { X, Search, Plus, Share, ArrowUpCircle, ArrowDownCircle } from "lucide-react"

export interface Expense {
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
  const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedType, setSelectedType] = useState<"all" | "credit" | "debit">("all")
  const [splitDialogOpen, setSplitDialogOpen] = useState(false)
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null)

  useEffect(() => {
    filterExpenses()
  }, [expenses, searchTerm, selectedCategory, selectedType])

  const filterExpenses = () => {
    let filtered = expenses

    if (searchTerm) {
      filtered = filtered.filter(
        (expense) =>
          expense.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
          expense.spend_category.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    if (selectedCategory !== "all") {
      filtered = filtered.filter((expense) => expense.spend_category === selectedCategory)
    }

    if (selectedType !== "all") {
      filtered = filtered.filter((expense) => expense.direction.toLowerCase() === selectedType)
    }

    setFilteredExpenses(filtered)
  }

  const getUniqueCategories = () => {
    const categories = [...new Set(expenses.map((e) => e.spend_category))]
    return categories.sort()
  }

  const handleSplitTransaction = (expense: Expense) => {
    if (expense.direction.toLowerCase() === "debit") {
      setSelectedExpense(expense)
      setSplitDialogOpen(true)
    }
  }

  const handleSplitCreated = () => {
    setSplitDialogOpen(false)
    setSelectedExpense(null)
  }

  const handleEditExpense = (expense: Expense) => {
    setExpenseToEdit(expense)
    setEditDialogOpen(true)
  }

  const handleEditComplete = async (
    updatedExpense: Pick<Expense, "id" | "category" | "spend_category" | "account_last4">,
  ) => {
    await onEditTransaction(updatedExpense)
    setEditDialogOpen(false)
    setExpenseToEdit(null)
  }

  const handleDeleteExpense = async (expenseId: string) => {
    await onDeleteTransaction(expenseId)
  }

  const creditExpenses = filteredExpenses.filter((e) => e.direction.toLowerCase() === "credit")
  const debitExpenses = filteredExpenses.filter((e) => e.direction.toLowerCase() === "debit")

  const totalCredit = creditExpenses.reduce((sum, e) => sum + e.amount, 0)
  const totalDebit = debitExpenses.reduce((sum, e) => sum + e.amount, 0)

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

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0">
          <DialogHeader className="p-6 pb-0">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-semibold">All Transactions - {month}</DialogTitle>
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
                  onChange={(e) => setSelectedType(e.target.value as "all" | "credit" | "debit")}
                  className="px-3 py-2 border rounded-md text-sm"
                >
                  <option value="all">All Types</option>
                  <option value="credit">Income</option>
                  <option value="debit">Expense</option>
                </select>
                <Button onClick={() => setAddDialogOpen(true)} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add
                </Button>
              </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-green-600 font-medium">Total Income</p>
                <p className="text-lg font-bold text-green-700 amount-display">
                  ₹{totalCredit.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <p className="text-sm text-red-600 font-medium">Total Expenses</p>
                <p className="text-lg font-bold text-red-700 amount-display">₹{totalDebit.toLocaleString("en-IN")}</p>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-600 font-medium">Net Amount</p>
                <p
                  className={`text-lg font-bold amount-display ${totalCredit - totalDebit >= 0 ? "text-green-700" : "text-red-700"}`}
                >
                  ₹{(totalCredit - totalDebit).toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            {/* Transactions */}
            <Tabs defaultValue="all" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="all">All ({filteredExpenses.length})</TabsTrigger>
                <TabsTrigger value="credit">Income ({creditExpenses.length})</TabsTrigger>
                <TabsTrigger value="debit">Expenses ({debitExpenses.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="mt-4">
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {filteredExpenses.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">No transactions found</p>
                      </div>
                    ) : (
                      filteredExpenses.map((expense) => (
                        <div
                          key={expense.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center space-x-3 flex-1">
                            <div className="p-2 bg-background rounded-lg shadow-sm">
                              {expense.direction.toLowerCase() === "credit" ? (
                                <ArrowUpCircle className="h-4 w-4 text-green-400" />
                              ) : (
                                <ArrowDownCircle className="h-4 w-4 text-red-400" />
                              )}
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-sm">{expense.category}</p>
                              <p className="text-xs text-muted-foreground">{getAccountInfo(expense)}</p>
                            </div>
                          </div>
                          <div className="text-right mr-4">
                            <p
                              className={`font-bold amount-display ${expense.direction.toLowerCase() === "credit" ? "text-green-500" : "text-red-500"}`}
                            >
                              ₹{expense.amount.toLocaleString("en-IN")}
                            </p>
                            <p className="text-xs text-muted-foreground">{formatTransactionDate(expense.date)}</p>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditExpense(expense)}
                              className="h-8 w-8 p-0"
                            >
                              <span className="sr-only">Edit</span>
                              ✏️
                            </Button>
                            {expense.direction.toLowerCase() === "debit" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSplitTransaction(expense)}
                                className="h-8 w-8 p-0"
                              >
                                <Share className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="credit" className="mt-4">
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {creditExpenses.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">No income transactions found</p>
                      </div>
                    ) : (
                      creditExpenses.map((expense) => (
                        <div
                          key={expense.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center space-x-3 flex-1">
                            <div className="p-2 bg-background rounded-lg shadow-sm">
                              <ArrowUpCircle className="h-4 w-4 text-green-400" />
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-sm">{expense.category}</p>
                              <p className="text-xs text-muted-foreground">{getAccountInfo(expense)}</p>
                            </div>
                          </div>
                          <div className="text-right mr-4">
                            <p className="font-bold text-green-500 amount-display">
                              ₹{expense.amount.toLocaleString("en-IN")}
                            </p>
                            <p className="text-xs text-muted-foreground">{formatTransactionDate(expense.date)}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditExpense(expense)}
                            className="h-8 w-8 p-0"
                          >
                            <span className="sr-only">Edit</span>
                            ✏️
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="debit" className="mt-4">
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {debitExpenses.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">No expense transactions found</p>
                      </div>
                    ) : (
                      debitExpenses.map((expense) => (
                        <div
                          key={expense.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center space-x-3 flex-1">
                            <div className="p-2 bg-background rounded-lg shadow-sm">
                              <ArrowDownCircle className="h-4 w-4 text-red-400" />
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-sm">{expense.category}</p>
                              <p className="text-xs text-muted-foreground">{getAccountInfo(expense)}</p>
                            </div>
                          </div>
                          <div className="text-right mr-4">
                            <p className="font-bold text-red-500 amount-display">
                              ₹{expense.amount.toLocaleString("en-IN")}
                            </p>
                            <p className="text-xs text-muted-foreground">{formatTransactionDate(expense.date)}</p>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditExpense(expense)}
                              className="h-8 w-8 p-0"
                            >
                              <span className="sr-only">Edit</span>
                              ✏️
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSplitTransaction(expense)}
                              className="h-8 w-8 p-0"
                            >
                              <Share className="h-3 w-3" />
                            </Button>
                          </div>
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
          setSelectedExpense(null)
        }}
        onCreated={handleSplitCreated}
        transaction={selectedExpense}
        selectedGroupId={null}
      />

      <AddTransactionDialog
        isOpen={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        onAdd={onAddTransaction}
        userId={userId}
      />

      <EditTransactionDialog
        isOpen={editDialogOpen}
        onClose={() => {
          setEditDialogOpen(false)
          setExpenseToEdit(null)
        }}
        onEdit={handleEditComplete}
        onDelete={handleDeleteExpense}
        expense={expenseToEdit}
      />
    </>
  )
}
