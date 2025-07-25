"use client"

import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

interface OnboardingStepperProps {
  currentStep: number
  totalSteps: number
}

export function OnboardingStepper({ currentStep, totalSteps }: OnboardingStepperProps) {
  return (
    <div className="flex items-center justify-center space-x-2 sm:space-x-4 mb-8 px-4">
      {Array.from({ length: 4 }, (_, i) => {
        const stepNumber = i + 1
        const isCompleted = stepNumber < currentStep
        const isCurrent = stepNumber === currentStep

        return (
          <div key={stepNumber} className="flex items-center">
            <div
              className={cn(
                "flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 transition-colors text-xs sm:text-sm",
                isCompleted
                  ? "bg-primary border-primary text-primary-foreground"
                  : isCurrent
                    ? "border-primary text-primary"
                    : "border-muted-foreground text-muted-foreground",
              )}
            >
              {isCompleted ? (
                <Check className="w-3 h-3 sm:w-4 sm:h-4" />
              ) : (
                <span className="font-medium">{stepNumber}</span>
              )}
            </div>
            {stepNumber < 4 && (
              <div
                className={cn(
                  "w-8 sm:w-12 h-0.5 ml-2 sm:ml-4 transition-colors",
                  stepNumber < currentStep ? "bg-primary" : "bg-muted-foreground",
                )}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
