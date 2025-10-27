"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface AddSubscriptionDialogProps {
  isOpen: boolean
  onClose: () => void
  onSave: (newSubscription: any) => Promise<void>
  userId: string | null
}

export function AddSubscriptionDialog({ isOpen, onClose, onSave, userId }: AddSubscriptionDialogProps) {
  const getDefaultNextDate = () => {
    const date = new Date()
    date.setDate(date.getDate() + 30)
    return date.toISOString().split("T")[0]
  }

  const [formData, setFormData] = useState({
    merchant: "",
    amount: "",
    cadence: "monthly",
    last_use_date: new Date().toISOString().split("T")[0],
    next_date: getDefaultNextDate(),
    bank_name: "",
    account_last4: "",
    currency: "INR",
  })
  const [isSaving, setIsSaving] = useState(false)

  const handleSave = async () => {
    if (!formData.merchant || !formData.amount || !userId) return

    setIsSaving(true)
    try {
      await onSave({
        ...formData,
        amount: Number.parseFloat(formData.amount),
        user_id: userId,
      })
      // Reset form
      setFormData({
        merchant: "",
        amount: "",
        cadence: "monthly",
        last_use_date: new Date().toISOString().split("T")[0],
        next_date: getDefaultNextDate(),
        bank_name: "",
        account_last4: "",
        currency: "INR",
      })
      onClose()
    } catch (error) {
      console.error("Error adding subscription:", error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] max-h-[85vh] overflow-y-auto">
        <DialogHeader className="space-y-1">
          <DialogTitle>Add Subscription</DialogTitle>
          <DialogDescription>Add a new subscription to track</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1">
            <Label htmlFor="merchant">Merchant *</Label>
            <Input
              id="merchant"
              placeholder="Netflix, Spotify, etc."
              value={formData.merchant}
              onChange={(e) => setFormData({ ...formData, merchant: e.target.value })}
              className="border-[#bbbda0]"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="amount">Amount *</Label>
            <Input
              id="amount"
              type="number"
              placeholder="0"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="border-[#bbbda0]"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="cadence">Frequency</Label>
            <Select value={formData.cadence} onValueChange={(value) => setFormData({ ...formData, cadence: value })}>
              <SelectTrigger className="border-[#bbbda0]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
                <SelectItem value="quarterly">Quarterly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="last_use_date">Last Used Date</Label>
            <Input
              id="last_use_date"
              type="date"
              value={formData.last_use_date}
              onChange={(e) => setFormData({ ...formData, last_use_date: e.target.value })}
              className="border-[#bbbda0] max-w-full h-10"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="next_date">Next Payment Date</Label>
            <Input
              id="next_date"
              type="date"
              value={formData.next_date}
              onChange={(e) => setFormData({ ...formData, next_date: e.target.value })}
              className="border-[#bbbda0] max-w-full h-10"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="bank_name">Bank Name</Label>
            <Input
              id="bank_name"
              placeholder="HDFC, ICICI, etc."
              value={formData.bank_name}
              onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
              className="border-[#bbbda0]"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="account_last4">Account Last 4 Digits</Label>
            <Input
              id="account_last4"
              placeholder="1234"
              maxLength={4}
              value={formData.account_last4}
              onChange={(e) => setFormData({ ...formData, account_last4: e.target.value })}
              className="border-[#bbbda0]"
            />
          </div>
        </div>
        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving || !formData.merchant || !formData.amount}
            className="bg-[#2d4900] hover:bg-[#2d4900]/90"
          >
            {isSaving ? "Adding..." : "Add Subscription"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
