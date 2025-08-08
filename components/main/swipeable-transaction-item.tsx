"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { ArrowUpCircle, ArrowDownCircle, Edit, Trash2 } from 'lucide-react'
import type { Expense } from "@/app/(main)/insights/page"
import { TransactionDetailDialog } from "./transaction-detail-dialog"

interface SwipeableTransactionItemProps {
  transaction: Expense
  onEdit: (transaction: Expense) => void
  onDelete: (transactionId: string) => void
}

export function SwipeableTransactionItem({ transaction, onEdit, onDelete }: SwipeableTransactionItemProps) {
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false)
  const [translateX, setTranslateX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [startX, setStartX] = useState(0)
  const itemRef = useRef<HTMLDivElement>(null)

  const isCredit = transaction.direction?.toLowerCase() === "credit"

  const getAccountInfo = () => {
    if (transaction.is_manual_entry) {
      return "Manual Entry"
    }
    if (transaction.account_last4) {
      return `Account •••• ${transaction.account_last4}`
    }
    if (transaction.card_last4) {
      return `Card •••• ${transaction.card_last4}`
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

  // Touch handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    setStartX(e.touches[0].clientX)
    setIsDragging(true)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return
    
    const currentX = e.touches[0].clientX
    const diffX = currentX - startX
    
    // Only allow left swipe (negative values)
    if (diffX < 0) {
      setTranslateX(Math.max(diffX, -120))
    }
  }

  const handleTouchEnd = () => {
    setIsDragging(false)
    
    // If swiped more than 60px, show actions
    if (translateX < -60) {
      setTranslateX(-120)
    } else {
      setTranslateX(0)
    }
  }

  // Mouse handlers for desktop
  const handleMouseDown = (e: React.MouseEvent) => {
    setStartX(e.clientX)
    setIsDragging(true)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    
    const currentX = e.clientX
    const diffX = currentX - startX
    
    if (diffX < 0) {
      setTranslateX(Math.max(diffX, -120))
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
    
    if (translateX < -60) {
      setTranslateX(-120)
    } else {
      setTranslateX(0)
    }
  }

  // Click handler for showing transaction details
  const handleClick = (e: React.MouseEvent) => {
    // Don't open dialog if user is interacting with action buttons
    if (translateX < -60) return
    
    // Don't open dialog if this was a drag operation
    if (Math.abs(translateX) > 5) return
    
    setIsDetailDialogOpen(true)
  }

  // Reset swipe when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (itemRef.current && !itemRef.current.contains(event.target as Node)) {
        setTranslateX(0)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  return (
    <>
      <div 
        ref={itemRef}
        className="relative overflow-hidden bg-muted/30 rounded-lg"
      >
        {/* Action buttons (revealed on swipe) */}
        <div className="absolute right-0 top-0 h-full flex items-center bg-red-500/20 px-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onEdit(transaction)}
            className="mr-1 h-8 w-8 p-0 hover:bg-blue-500/20"
          >
            <Edit className="h-4 w-4 text-blue-400" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onDelete(transaction.id)}
            className="h-8 w-8 p-0 hover:bg-red-500/20"
          >
            <Trash2 className="h-4 w-4 text-red-400" />
          </Button>
        </div>

        {/* Main transaction item */}
        <div
          className="flex items-center justify-between p-3 bg-muted/30 hover:bg-muted/50 transition-all duration-200 cursor-pointer"
          style={{ transform: `translateX(${translateX}px)` }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onClick={handleClick}
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-background rounded-lg shadow-sm">
              {isCredit ? (
                <ArrowUpCircle className="h-4 w-4 text-green-400" />
              ) : (
                <ArrowDownCircle className="h-4 w-4 text-red-400" />
              )}
            </div>
            <div>
              <p className="font-semibold text-sm">{transaction.category}</p>
              <p className="text-xs text-muted-foreground">{getAccountInfo()}</p>
            </div>
          </div>
          <div className="text-right">
            <p className={`font-bold amount-display ${isCredit ? "text-green-500" : "text-red-500"}`}>
              ₹{transaction.amount.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-muted-foreground">{formatTransactionDate(transaction.date)}</p>
          </div>
        </div>
      </div>

      <TransactionDetailDialog
        isOpen={isDetailDialogOpen}
        onClose={() => setIsDetailDialogOpen(false)}
        transaction={transaction}
      />
    </>
  )
}
