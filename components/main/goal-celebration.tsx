"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { Trophy, Sparkles } from "lucide-react"

interface GoalCelebrationProps {
  goalName: string
  onComplete: () => void
}

export const GoalCelebration: React.FC<GoalCelebrationProps> = ({ goalName, onComplete }) => {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false)
      setTimeout(onComplete, 300) // Wait for fade out animation
    }, 3000)

    return () => clearTimeout(timer)
  }, [onComplete])

  if (!isVisible) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in-0 duration-300">
      {/* Confetti Animation */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(50)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 animate-bounce"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              backgroundColor: ["#ff6b6b", "#4ecdc4", "#45b7d1", "#96ceb4", "#feca57", "#ff9ff3"][
                Math.floor(Math.random() * 6)
              ],
              animationDelay: `${Math.random() * 2}s`,
              animationDuration: `${1 + Math.random() * 2}s`,
              transform: `rotate(${Math.random() * 360}deg)`,
            }}
          />
        ))}
      </div>

      {/* Celebration Message */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 mx-4 max-w-md text-center shadow-2xl animate-in zoom-in-95 duration-500">
        <div className="flex justify-center mb-4">
          <div className="relative">
            <Trophy className="h-16 w-16 text-yellow-500 animate-pulse" />
            <Sparkles className="h-6 w-6 text-yellow-400 absolute -top-1 -right-1 animate-spin" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">🎉 Congratulations! 🎉</h2>

        <p className="text-gray-600 dark:text-gray-300 mb-4">You've successfully achieved your goal:</p>

        <p className="text-lg font-semibold text-green-600 dark:text-green-400 mb-4">"{goalName}"</p>

        <p className="text-sm text-gray-500 dark:text-gray-400">
          Amazing work! You're one step closer to financial freedom! 🚀
        </p>
      </div>
    </div>
  )
}
