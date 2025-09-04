"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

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
  "Transfer",
  "Pets",
  "Supplies",
  "Credit Repayment",
  "Cash Withdrawal",
  "Others",
]

interface EditTransactionDialogProps {
  isOpen: boolean
  onClose: () => void
  transaction: any
  onSave: (updatedTransaction: any) => Promise<void>
}

export function EditTransactionDialog({ isOpen, onClose, transaction, onSave }: EditTransactionDialogProps) {
  const [category, setCategory] = useState("")
  const [spendCategory, setSpendCategory] = useState("")
  const [accountLast4, setAccountLast4] = useState("")
  const [cardLast4, setCardLast4] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (transaction) {
      setCategory(transaction.category || "")
      setSpendCategory(transaction.spend_category || "")
      setAccountLast4(transaction.account_last4 || "")
      setCardLast4(transaction.card_last4 || "")
    }
  }, [transaction])

  const handleSave = async () => {
    if (!transaction || !category || !spendCategory) return

    setIsLoading(true)
    try {
      await onSave({
        id: transaction.id,
        category,
        spend_category: spendCategory,
        account_last4: accountLast4 || null,
        card_last4: cardLast4 || null,
      })
      onClose()
    } catch (error) {
      console.error("Error updating transaction:", error)
    } finally {
      setIsLoading(false)
    }
  }

  if (!transaction) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Transaction</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="edit-category">Transaction Description</Label>
            <Input
              id="edit-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g., Grocery shopping at Walmart"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="edit-spend-category">Category</Label>
            <Select value={spendCategory} onValueChange={setSpendCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {VALID_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="edit-account">Account Last 4 Digits</Label>
            <Input
              id="edit-account"
              value={accountLast4}
              onChange={(e) => setAccountLast4(e.target.value)}
              placeholder="1234"
              maxLength={4}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="edit-card">Card Last 4 Digits</Label>
            <Input
              id="edit-card"
              value={cardLast4}
              onChange={(e) => setCardLast4(e.target.value)}
              placeholder="5678"
              maxLength={4}
            />
          </div>
        </div>
        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading || !category || !spendCategory}>
            {isLoading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
