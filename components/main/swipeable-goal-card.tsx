"use client"

import type React from "react"

import { useState, useRef, useImperativeHandle, forwardRef } from "react"
import { motion, type PanInfo } from "framer-motion"
import { Edit3, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface SwipeableGoalCardProps {
  children: React.ReactNode
  onEdit: () => void
  onDelete: () => void
}

export interface SwipeableGoalCardRef {
  resetPosition: () => void
}

export const SwipeableGoalCard = forwardRef<SwipeableGoalCardRef, SwipeableGoalCardProps>(
  ({ children, onEdit, onDelete }, ref) => {
    const [isRevealed, setIsRevealed] = useState(false)
    const constraintsRef = useRef(null)

    useImperativeHandle(ref, () => ({
      resetPosition: () => {
        setIsRevealed(false)
      },
    }))

    const handleDragEnd = (event: any, info: PanInfo) => {
      const threshold = 80

      if (info.offset.x > threshold) {
        setIsRevealed(true)
      } else {
        setIsRevealed(false)
      }
    }

    const handleEdit = () => {
      onEdit()
      setIsRevealed(false)
    }

    const handleDelete = () => {
      onDelete()
      setIsRevealed(false)
    }

    return (
      <div className="relative overflow-hidden rounded-lg" ref={constraintsRef}>
        {/* Action Buttons (Hidden behind the card) */}
        <div className="absolute inset-y-0 left-0 flex items-center">
          <div className="flex h-full">
            <Button
              onClick={handleEdit}
              className="h-full rounded-none bg-blue-500 hover:bg-blue-600 text-white px-6 flex flex-col items-center justify-center space-y-1"
            >
              <Edit3 className="h-5 w-5" />
              <span className="text-xs">Edit</span>
            </Button>
            <Button
              onClick={handleDelete}
              className="h-full rounded-none bg-red-500 hover:bg-red-600 text-white px-6 flex flex-col items-center justify-center space-y-1"
            >
              <Trash2 className="h-5 w-5" />
              <span className="text-xs">Delete</span>
            </Button>
          </div>
        </div>

        {/* Main Card Content */}
        <motion.div
          drag="x"
          dragConstraints={constraintsRef}
          dragElastic={0.1}
          onDragEnd={handleDragEnd}
          animate={{
            x: isRevealed ? 120 : 0,
          }}
          transition={{
            type: "spring",
            stiffness: 300,
            damping: 30,
          }}
          className="relative z-10 bg-background"
          style={{ touchAction: "pan-y" }}
        >
          {children}
        </motion.div>

        {/* Overlay to close when tapping outside */}
        {isRevealed && <div className="fixed inset-0 z-0" onClick={() => setIsRevealed(false)} />}
      </div>
    )
  },
)

SwipeableGoalCard.displayName = "SwipeableGoalCard"
