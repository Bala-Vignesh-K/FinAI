"use client"

import { motion } from "framer-motion"
import { Edit, Trash2, CreditCard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState } from "react"

interface Subscription {
  id: string
  merchant: string
  amount: number
  next_date: string
  last_use_date: string
  bank_name: string
  account_last4: string
  cadence: string
  currency: string
}

interface SwipeableSubscriptionItemProps {
  subscription: Subscription
  onEdit: (subscription: Subscription) => void
  onDelete: (id: string) => void
}

export function SwipeableSubscriptionItem({ subscription, onEdit, onDelete }: SwipeableSubscriptionItemProps) {
  const [isOpen, setIsOpen] = useState(false)

  const formatDate = (dateString: string | null) => {
    if (!dateString || dateString === null || dateString === "null") {
      return "Not available"
    }

    const date = new Date(dateString)
    if (isNaN(date.getTime()) || date.getFullYear() === 1970) {
      return "Not available"
    }

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const calculateNextPaymentDate = (lastUsedDate: string | null) => {
    if (!lastUsedDate || lastUsedDate === null || lastUsedDate === "null") {
      return "Not available"
    }

    const lastUsed = new Date(lastUsedDate)
    if (isNaN(lastUsed.getTime()) || lastUsed.getFullYear() === 1970) {
      return "Not available"
    }

    const nextPayment = new Date(lastUsed)
    nextPayment.setDate(nextPayment.getDate() + 30)

    return nextPayment.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const handleDragEnd = (event: any, info: any) => {
    const threshold = -50 // Snap threshold at 50px
    if (info.offset.x < threshold) {
      setIsOpen(true) // Snap to open position
    } else {
      setIsOpen(false) // Snap to closed position
    }
  }

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Action buttons layer */}
      <div className="absolute inset-0 flex items-center justify-end rounded-lg">
        <div className="flex items-center space-x-2 pr-3">
          <Button
            size="sm"
            variant="secondary"
            className="bg-blue-500 hover:bg-blue-600 text-white"
            onClick={() => onEdit(subscription)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="bg-red-500 hover:bg-red-600 text-white"
            onClick={() => onDelete(subscription.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main subscription card */}
      <motion.div
        className="relative cred-card p-4 cursor-pointer"
        drag="x"
        dragConstraints={{ left: -100, right: 0 }}
        dragElastic={0}
        animate={{ x: isOpen ? -100 : 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        onDragEnd={handleDragEnd}
        whileDrag={{ scale: 0.98 }}
      >
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <CreditCard className="h-4 w-4 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="font-semibold">{subscription.merchant}</h3>
              <p className="text-sm text-muted-foreground capitalize">
                {subscription.cadence || "Monthly"} • {subscription.currency || "INR"}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-bold text-lg">₹{subscription.amount.toLocaleString("en-IN")}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Next Payment</p>
            <p className="font-medium">{calculateNextPaymentDate(subscription.last_use_date)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Last Used</p>
            <p className="font-medium">{formatDate(subscription.last_use_date)}</p>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-border">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{subscription.bank_name}</span>
            <span className="font-mono text-muted-foreground">•••• {subscription.account_last4}</span>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
