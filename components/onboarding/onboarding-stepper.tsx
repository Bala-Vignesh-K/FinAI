"use client"

import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

interface OnboardingStepperProps {
  currentStep: number
  totalSteps: number
}

export function OnboardingStepper({ currentStep, totalSteps }: OnboardingStepperProps) {
  return (
    <div className="flex items-center justify-center space-x-4 mb-8">
      {Array.from({ length: totalSteps }, (_, i) => {
        const stepNumber = i + 1
        const isCompleted = stepNumber < currentStep
        const isCurrent = stepNumber === currentStep

        return (
          <div key={stepNumber} className="flex items-center">
            <div
              className={cn(
                "flex items-center justify-center w-8 h-8 rounded-full border-2 transition-colors",
                isCompleted
                  ? "bg-primary border-primary text-primary-foreground"
                  : isCurrent
                    ? "border-primary text-primary"
                    : "border-muted-foreground text-muted-foreground",
              )}
            >
              {isCompleted ? <Check className="w-4 h-4" /> : <span className="text-sm font-medium">{stepNumber}</span>}
            </div>
            {stepNumber < totalSteps && (
              <div
                className={cn(
                  "w-12 h-0.5 ml-4 transition-colors",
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
