"use client"

import type React from "react"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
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

type NewTransactionData = Omit<Expense, "id" | "user_id" | "created_at" | "date"> & {
  description?: string
}

interface AddTransactionDialogProps {
  isOpen: boolean
  onClose: () => void
  onSave: (newTransaction: Partial<Expense>) => Promise<void>
  userId: string | null
}

export function AddTransactionDialog({ isOpen, onClose, onSave, userId }: AddTransactionDialogProps) {
  const [formData, setFormData] = useState({
    category: "",
    spend_category: "",
    amount: 0,
    direction: "debit",
  })
  const [isSaving, setIsSaving] = useState(false)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: name === "amount" ? Number(value) : value,
    }))
  }

  const handleSelectChange = (name: "spend_category" | "direction", value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (name === "spend_category" && !formData.category) {
      setFormData((prev) => ({ ...prev, category: value }))
    }
  }

  const handleSave = async () => {
    if (!userId) return
    setIsSaving(true)
    const newTransaction: Partial<Expense> = {
      ...formData,
      user_id: userId,
      date: new Date().toISOString(),
      created_at: new Date().toISOString(),
    }
    await onSave(newTransaction)
    setIsSaving(false)
    onClose()
  }

  const isFormValid = useMemo(() => {
    return formData.spend_category && formData.category && formData.amount > 0
  }, [formData])

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] bg-background z-[60]">
        <DialogHeader>
          <DialogTitle>Add New Transaction</DialogTitle>
        </DialogHeader>
        <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogClose>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="spend_category">Spend Category</Label>
            <Select onValueChange={(value) => handleSelectChange("spend_category", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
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
            <Label htmlFor="category">Transaction Category</Label>
            <Input
              id="category"
              name="category"
              value={formData.category}
              onChange={handleInputChange}
              placeholder="e.g., Zomato, Amazon"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="amount">Amount (₹)</Label>
            <Input id="amount" name="amount" type="number" value={formData.amount} onChange={handleInputChange} />
          </div>
          <div className="grid gap-2">
            <Label>Type</Label>
            <RadioGroup
              defaultValue="debit"
              className="flex gap-4"
              onValueChange={(value) => handleSelectChange("direction", value)}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="debit" id="debit" />
                <Label htmlFor="debit">Debit</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="credit" id="credit" />
                <Label htmlFor="credit">Credit</Label>
              </div>
            </RadioGroup>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving || !isFormValid}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {isSaving ? "Saving..." : "Save Transaction"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
