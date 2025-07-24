"use client"

import type React from "react"
import { motion, type PanInfo } from "framer-motion"
import { Trash2, Pencil } from "lucide-react"
import { useState } from "react"

interface SwipeableGoalCardProps {
  children: React.ReactNode
  onEdit: () => void
  onDelete: () => void
}

const ACTION_WIDTH = 160 // Width of the actions container in pixels

export function SwipeableGoalCard({ children, onEdit, onDelete }: SwipeableGoalCardProps) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setIsDragging(false)
    const { offset, velocity } = info
    // Logic to snap open/closed can be added here if needed
    // For now, it just reveals on drag
  }

  return (
    <div className="relative w-full overflow-hidden">
      {/* Actions Container (behind the card) */}
      <div className="absolute top-0 right-0 h-full flex items-center">
        <button
          onClick={onEdit}
          className="h-full w-20 flex flex-col items-center justify-center bg-blue-500 text-white transition-colors hover:bg-blue-600"
        >
          <Pencil className="h-5 w-5" />
          <span className="text-xs mt-1">Edit</span>
        </button>
        <button
          onClick={onDelete}
          className="h-full w-20 flex flex-col items-center justify-center bg-red-500 text-white transition-colors hover:bg-red-600"
        >
          <Trash2 className="h-5 w-5" />
          <span className="text-xs mt-1">Delete</span>
        </button>
      </div>

      {/* Draggable Card */}
      <motion.div
        drag="x"
        dragConstraints={{ left: -ACTION_WIDTH, right: 0 }}
        dragElastic={0.1}
        onDragStart={() => setIsDragging(true)}
        onDragEnd={handleDragEnd}
        className="relative bg-card z-10"
        style={{ touchAction: "pan-y" }} // Allow vertical scroll on touch devices
      >
        {children}
      </motion.div>
    </div>
  )
}
