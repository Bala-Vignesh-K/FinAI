"use client"

import type React from "react"

import { motion, type PanInfo } from "framer-motion"
import { Trash2, Pencil } from "lucide-react"
import { useState } from "react"

interface SwipeableGoalCardProps {
  children: React.ReactNode
  onEdit: () => void
  onDelete: () => void
  resetSwipe?: () => void
}

const ACTION_WIDTH = 160 // Width of the actions container in pixels

export function SwipeableGoalCard({ children, onEdit, onDelete, resetSwipe }: SwipeableGoalCardProps) {
  const [isOpen, setIsOpen] = useState(false)

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const { offset } = info

    // Determine if we should snap to open or closed position
    if (offset.x < -ACTION_WIDTH / 2) {
      setIsOpen(true)
    } else {
      setIsOpen(false)
    }
  }

  // Reset function to snap back to original position
  const resetPosition = () => {
    setIsOpen(false)
  }

  // Expose reset function to parent
  if (resetSwipe) {
    resetSwipe = resetPosition
  }

  return (
    <div className="relative w-full overflow-hidden">
      {/* Actions Container (behind the card) */}
      <div className="absolute top-0 right-0 h-full flex items-center justify-end px-4 w-40">
        <button
          onClick={() => {
            onEdit()
            resetPosition()
          }}
          className="h-full w-20 flex flex-col items-center justify-center transition-colors"
        >
          <Pencil className="h-5 w-5 text-gray-500" />
          <span className="text-xs mt-1 text-gray-500">Edit</span>
        </button>
        <button
          onClick={() => {
            onDelete()
            resetPosition()
          }}
          className="h-full w-20 flex flex-col items-center justify-center transition-colors"
        >
          <Trash2 className="h-5 w-5 text-red-500" />
          <span className="text-xs mt-1 text-red-500">Delete</span>
        </button>
      </div>

      {/* Draggable Card */}
      <motion.div
        drag="x"
        dragConstraints={{ left: -ACTION_WIDTH, right: 0 }}
        dragElastic={0}
        onDragEnd={handleDragEnd}
        animate={{ x: isOpen ? -ACTION_WIDTH : 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="relative bg-card z-10"
        style={{ touchAction: "pan-y" }}
      >
        {children}
      </motion.div>
    </div>
  )
}
