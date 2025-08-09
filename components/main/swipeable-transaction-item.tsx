"use client"

import type React from "react"
import type { Transaction } from "../../types"
import { SwipeableListItem } from "./swipeable-list-item"

interface SwipeableTransactionItemProps {
  transaction: Transaction
  onView?: (transaction: any) => void
  // Other existing props
}

const SwipeableTransactionItem: React.FC<SwipeableTransactionItemProps> = ({ transaction, onView }) => {
  return (
    <SwipeableListItem>
      <div
        className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer"
        onClick={() => onView?.(transaction)}
      >
        {/* Existing content */}
        <div>{transaction.description}</div>
        <div>{transaction.amount}</div>
      </div>
    </SwipeableListItem>
  )
}

export default SwipeableTransactionItem
