"use client"

import { motion } from "framer-motion"
import type { FC } from "react"
import { Edit, Trash2 } from "lucide-react"

interface SwipeableTransactionItemProps {
  transaction: {
    id: string
    description: string
    amount: number
    date: Date
  }
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

const SwipeableTransactionItem: FC<SwipeableTransactionItemProps> = ({ transaction, onEdit, onDelete }) => {
  return (
    <motion.div className="relative bg-white rounded-md shadow-sm overflow-hidden" layout>
      <div className="px-4 py-3">
        <p className="text-sm font-medium text-gray-900">{transaction.description}</p>
        <p className="text-xs text-gray-500">{transaction.date.toLocaleDateString()}</p>
        <p className="text-base font-semibold text-gray-900">${transaction.amount.toFixed(2)}</p>
      </div>

      <motion.div className="absolute top-0 right-0 h-full flex items-center">
        <button
          className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 h-full"
          onClick={() => onEdit(transaction.id)}
        >
          <Edit className="h-6 w-6" />
        </button>
        <button
          className="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 h-full"
          onClick={() => onDelete(transaction.id)}
        >
          <Trash2 className="h-6 w-6" />
        </button>
      </motion.div>
    </motion.div>
  )
}

export { SwipeableTransactionItem }
export default SwipeableTransactionItem
