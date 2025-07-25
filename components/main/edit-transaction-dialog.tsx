"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { X, Loader2 } from "lucide-react"
import type { Expense } from "@/app/(main)/insights/page"

const VALID_CATEGORIES = [
  "Food & Dining",
  "Groceries",
  "Shopping",
  "Transport",
  "Entertainment",
  "Utilities",
  "Health & Medical",
  "Education",
  "Kids & Baby",
  "Subscriptions",
  "Bills & Dues",
  "Investments",
  "Gifts & Donations",
  "Income",
  "Others",
] as const

interface EditTransactionDialogProps {
  isOpen: boolean
  onClose: () => void
  transaction: Expense | null
  onSave: (updatedTransaction: Pick<Expense, "id" | "category" | "spend_category" | "account_last4">) => Promise<void>
}

export function EditTransactionDialog({ isOpen, onClose, transaction, onSave }: EditTransactionDialogProps) {
  const [category, setCategory] = useState("")
  const [spendCategory, setSpendCategory] = useState("")
  const [accountLast4, setAccountLast4] = useState<string | null | undefined>("")
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (transaction) {
      setCategory(transaction.category)
      setSpendCategory(transaction.spend_category)
      setAccountLast4(transaction.account_last4)
    }
  }, [transaction])

  const handleSave = async () => {
    if (!transaction) return
    setIsSaving(true)
    await onSave({
      id: transaction.id,
      category,
      spend_category: spendCategory,
      account_last4: accountLast4,
    })
    setIsSaving(false)
    onClose()
  }

  const showAccountInput = !transaction?.is_manual_entry && !transaction?.card_last4 && !transaction?.account_last4

  if (!transaction) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] bg-background z-[60]">
        <DialogHeader>
          <DialogTitle>Edit Transaction</DialogTitle>
          <div className="text-sm text-muted-foreground pt-1">
            Amount:{" "}
            <span
              className={
                transaction.direction.toLowerCase() === "credit" ? "text-green-500 font-bold" : "text-red-500 font-bold"
              }
            >
              ₹{transaction.amount.toLocaleString("en-IN")}
            </span>
          </div>
        </DialogHeader>
        <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogClose>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="category">Transaction Name</Label>
            <Input id="category" value={category} onChange={(e) => setCategory(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="spend_category">Spend Category</Label>
            <Select value={spendCategory} onValueChange={setSpendCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent position="popper" className="z-[70]">
                {VALID_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {showAccountInput && (
            <div className="grid gap-2">
              <Label htmlFor="account_last4">Account Number (last 4 digits)</Label>
              <Input
                id="account_last4"
                value={accountLast4 || ""}
                onChange={(e) => setAccountLast4(e.target.value)}
                maxLength={4}
                placeholder="e.g., 1234"
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
