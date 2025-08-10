"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  ArrowUpCircle,
  ArrowDownCircle,
  CreditCard,
  Building2,
  Calendar,
  Tag,
  FileText,
  Users,
  FileTextIcon,
} from "lucide-react"
import type { Expense } from "@/app/(main)/insights/page"
import { GroupSelectionDialog } from "./group-selection-dialog"

interface TransactionDetailDialogProps {
  isOpen: boolean
  onClose: () => void
  transaction: Expense | null
}

export function TransactionDetailDialog({ isOpen, onClose, transaction }: TransactionDetailDialogProps) {
  const [isGroupSelectionOpen, setIsGroupSelectionOpen] = useState(false)
  if (!transaction) return null

  const isCredit = transaction.direction?.toLowerCase() === "credit"
  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })

  const getAccountInfo = () => {
    if (transaction.is_manual_entry) {
      return { type: "Manual Entry", icon: FileText }
    }
    if (transaction.card_last4) {
      return { type: `Credit Card •••• ${transaction.card_last4}`, icon: CreditCard }
    }
    if (transaction.account_last4) {
      return { type: `Bank Account •••• ${transaction.account_last4}`, icon: Building2 }
    }
    return { type: "Unknown", icon: FileText }
  }
  const accountInfo = getAccountInfo()

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md mx-auto bg-background border border-gray-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
              {isCredit ? (
                <ArrowUpCircle className="h-5 w-5 text-green-500" />
              ) : (
                <ArrowDownCircle className="h-5 w-5 text-red-500" />
              )}
              Transaction Details
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Amount */}
            <div className="text-center py-2">
              <p className={`text-3xl font-bold ${isCredit ? "text-green-500" : "text-red-500"}`}>
                {isCredit ? "+" : "-"}₹{transaction.amount.toLocaleString("en-IN")}
              </p>
              <Badge variant={isCredit ? "default" : "destructive"} className="mt-2">
                {isCredit ? "Credit" : "Debit"}
              </Badge>
            </div>

            {/* Description */}
            {transaction?.description ? (
              <div className="flex items-start gap-3">
                <FileTextIcon className="h-4 w-4 mt-1 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Description</p>
                  <p className="font-medium">{transaction.description}</p>
                </div>
              </div>
            ) : null}

            <Separator />

            {/* Transaction Details */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Tag className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Category</p>
                  <p className="font-medium">{transaction.category}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Tag className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Spend Category</p>
                  <p className="font-medium">{transaction.spend_category}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium">{formatDate(transaction.date)}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <accountInfo.icon className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Account</p>
                  <p className="font-medium">{accountInfo.type}</p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Split Expense Button only for debits */}
            {!isCredit && (
              <Button
                onClick={() => setIsGroupSelectionOpen(true)}
                className="w-full bg-purple-600 hover:bg-purple-700"
              >
                <Users className="mr-2 h-4 w-4" />
                Split Expense
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <GroupSelectionDialog
        isOpen={isGroupSelectionOpen}
        onClose={() => setIsGroupSelectionOpen(false)}
        transaction={transaction}
      />
    </>
  )
}
