"use client"

import type React from "react"
import { useRef } from "react"
import { motion, useAnimationControls, type PanInfo } from "framer-motion"
import { Edit, Trash2 } from "lucide-react"

interface SwipeableGoalCardProps {
  children: React.ReactNode
  onEdit: () => void
  onDelete: () => void
}

const ACTION_WIDTH = 160 // 80px for each button

export function SwipeableGoalCard({ children, onEdit, onDelete }: SwipeableGoalCardProps) {
  const controls = useAnimationControls()
  const dragContainerRef = useRef<HTMLDivElement>(null)

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const offset = info.offset.x
    const velocity = info.velocity.x

    if (offset > ACTION_WIDTH / 2 || velocity > 500) {
      controls.start({ x: ACTION_WIDTH })
    } else {
      controls.start({ x: 0 })
    }
  }

  const handleActionClick = (action: () => void) => {
    controls.start({ x: 0 })
    action()
  }

  return (
    <div ref={dragContainerRef} className="relative w-full overflow-hidden rounded-lg">
      <div className="absolute top-0 left-0 h-full flex items-center">
        <button
          onClick={() => handleActionClick(onEdit)}
          className="flex flex-col items-center justify-center w-20 h-full bg-blue-500 text-white transition-colors hover:bg-blue-600"
        >
          <Edit className="h-5 w-5 mb-1" />
          <span className="text-xs font-medium">Edit</span>
        </button>
        <button
          onClick={() => handleActionClick(onDelete)}
          className="flex flex-col items-center justify-center w-20 h-full bg-red-500 text-white transition-colors hover:bg-red-600"
        >
          <Trash2 className="h-5 w-5 mb-1" />
          <span className="text-xs font-medium">Delete</span>
        </button>
      </div>
      <motion.div
        className="relative"
        drag="x"
        dragConstraints={{ left: 0, right: ACTION_WIDTH }}
        dragElastic={0.2}
        onDragEnd={handleDragEnd}
        animate={controls}
        transition={{ type: "tween", ease: "easeOut", duration: 0.3 }}
      >
        {children}
      </motion.div>
    </div>
  )
}
