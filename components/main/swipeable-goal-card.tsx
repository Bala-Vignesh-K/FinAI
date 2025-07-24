"use client"

import type React from "react"
import { useState } from "react"
import { motion, type PanInfo } from "framer-motion"
import { Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface SwipeableGoalCardProps {
  children: React.ReactNode
  onEdit: () => void
  onDelete: () => void
}

export function SwipeableGoalCard({ children, onEdit, onDelete }: SwipeableGoalCardProps) {
  const [dragX, setDragX] = useState(0)
  const [isRevealed, setIsRevealed] = useState(false)

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const threshold = 80

    if (info.offset.x > threshold) {
      setIsRevealed(true)
      setDragX(120)
    } else if (info.offset.x < -threshold && isRevealed) {
      setIsRevealed(false)
      setDragX(0)
    } else {
      setDragX(isRevealed ? 120 : 0)
    }
  }

  const handleEdit = () => {
    onEdit()
    setIsRevealed(false)
    setDragX(0)
  }

  const handleDelete = () => {
    onDelete()
    setIsRevealed(false)
    setDragX(0)
  }

  return (
    <div className="relative overflow-hidden rounded-xl">
      {/* Action buttons background */}
      <div className="absolute inset-y-0 right-0 flex items-center">
        <motion.div
          className="flex h-full"
          initial={{ x: 120 }}
          animate={{ x: isRevealed ? 0 : 120 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          <Button
            onClick={handleEdit}
            className="h-full rounded-none bg-blue-500 hover:bg-blue-600 text-white px-6 flex flex-col items-center justify-center gap-1"
          >
            <Edit className="h-5 w-5" />
            <span className="text-xs font-medium">Edit</span>
          </Button>
          <Button
            onClick={handleDelete}
            className="h-full rounded-none bg-red-500 hover:bg-red-600 text-white px-6 flex flex-col items-center justify-center gap-1"
          >
            <Trash2 className="h-5 w-5" />
            <span className="text-xs font-medium">Delete</span>
          </Button>
        </motion.div>
      </div>

      {/* Main card content */}
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 120 }}
        dragElastic={0.1}
        onDragEnd={handleDragEnd}
        animate={{ x: dragX }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="relative z-10 bg-background"
        style={{ touchAction: "pan-y" }}
      >
        {children}
      </motion.div>
    </div>
  )
}
