import { cn } from "@/lib/utils"

interface OnboardingStepperProps {
  currentStep: number
  totalSteps: number
}

export function OnboardingStepper({ currentStep, totalSteps }: OnboardingStepperProps) {
  return (
    <div className="flex justify-center space-x-2 my-8">
      {Array.from({ length: totalSteps }).map((_, index) => (
        <div
          key={index}
          className={cn("h-2 w-8 rounded-full", index < currentStep ? "bg-money-green-500" : "bg-muted")}
        />
      ))}
    </div>
  )
}
