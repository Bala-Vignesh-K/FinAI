"use client"

import type React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { Activity, Shield, TrendingUp, Wallet, Heart, Brain } from "lucide-react"

interface ComponentScore {
  name: string
  value: number
  icon: React.ReactNode
  color: string
}

interface FinancialHealthSectionProps {
  overallScore: number
  componentScores: {
    tax_planning: number
    emergency_fund: number
    debt_management: number
    investment_health: number
    insurance_coverage: number
    behavioural_finance: number
  }
}

export function FinancialHealthSection({ overallScore, componentScores }: FinancialHealthSectionProps) {
  const components: ComponentScore[] = [
    {
      name: "Tax planning",
      value: componentScores.tax_planning,
      icon: <Wallet className="h-4 w-4" />,
      color: "from-blue-500 to-blue-600",
    },
    {
      name: "Emergency fund",
      value: componentScores.emergency_fund,
      icon: <Shield className="h-4 w-4" />,
      color: "from-green-500 to-green-600",
    },
    {
      name: "Debt management",
      value: componentScores.debt_management,
      icon: <TrendingUp className="h-4 w-4" />,
      color: "from-purple-500 to-purple-600",
    },
    {
      name: "Investment health",
      value: componentScores.investment_health,
      icon: <Activity className="h-4 w-4" />,
      color: "from-orange-500 to-orange-600",
    },
    {
      name: "Insurance coverage",
      value: componentScores.insurance_coverage,
      icon: <Heart className="h-4 w-4" />,
      color: "from-red-500 to-red-600",
    },
    {
      name: "Behavioural health",
      value: componentScores.behavioural_finance,
      icon: <Brain className="h-4 w-4" />,
      color: "from-cyan-500 to-cyan-600",
    },
  ]

  const getScoreColor = (score: number) => {
    if (score >= 70) return "#22c55e" // green
    if (score >= 40) return "#f59e0b" // orange
    return "#ef4444" // red
  }

  const getScoreGradient = (score: number) => {
    if (score >= 70) return "from-green-500 via-green-400 to-green-300"
    if (score >= 40) return "from-orange-500 via-yellow-400 to-yellow-300"
    return "from-red-500 via-orange-400 to-yellow-300"
  }

  // Calculate stroke dasharray for circular progress
  const getCircleProgress = (score: number, radius: number) => {
    const circumference = 2 * Math.PI * radius
    const progress = (score / 100) * circumference
    return { circumference, progress }
  }

  const mainRadius = 70
  const mainCircle = getCircleProgress(overallScore, mainRadius)

  const subRadius = 28

  return (
    <Card className="cred-card mb-4 border-[#bbbda0] shadow-[0_2px_8px_rgba(187,189,160,0.3)]">
      <CardContent className="p-4 sm:p-6">
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h3 className="text-lg font-bold">Financial Health</h3>
            <p className="text-sm text-muted-foreground">Your overall financial wellness score</p>
          </div>

          {/* Main Score Circle */}
          <div className="flex justify-center">
            <div className="relative">
              <svg className="w-48 h-48 transform -rotate-90" viewBox="0 0 160 160">
                {/* Background circle */}
                <circle
                  cx="80"
                  cy="80"
                  r={mainRadius}
                  fill="none"
                  className="stroke-muted-foreground/20"
                  strokeWidth="12"
                />
                {/* Progress circle with gradient */}
                <defs>
                  <linearGradient id="mainGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={getScoreColor(overallScore)} stopOpacity="1" />
                    <stop offset="100%" stopColor={getScoreColor(overallScore)} stopOpacity="0.6" />
                  </linearGradient>
                </defs>
                <circle
                  cx="80"
                  cy="80"
                  r={mainRadius}
                  fill="none"
                  stroke="url(#mainGradient)"
                  strokeWidth="12"
                  strokeDasharray={mainCircle.circumference}
                  strokeDashoffset={mainCircle.circumference - mainCircle.progress}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              {/* Score text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold" style={{ color: getScoreColor(overallScore) }}>
                  {Math.round(overallScore)}
                </span>
                <span className="text-sm text-muted-foreground mt-1">Overall Score</span>
              </div>
            </div>
          </div>

          {/* Component Scores Grid - 3 per row */}
          <div className="grid grid-cols-3 gap-3">
            {components.map((component, index) => {
              const circle = getCircleProgress(component.value, subRadius)
              return (
                <div key={index} className="flex flex-col items-center space-y-2">
                  {/* Mini circular progress */}
                  <div className="relative">
                    <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 64 64">
                      {/* Background circle */}
                      <circle
                        cx="32"
                        cy="32"
                        r={subRadius}
                        fill="none"
                        className="stroke-muted-foreground/20"
                        strokeWidth="6"
                      />
                      {/* Progress circle */}
                      <defs>
                        <linearGradient id={`gradient-${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor={getScoreColor(component.value)} stopOpacity="1" />
                          <stop offset="100%" stopColor={getScoreColor(component.value)} stopOpacity="0.6" />
                        </linearGradient>
                      </defs>
                      <circle
                        cx="32"
                        cy="32"
                        r={subRadius}
                        fill="none"
                        stroke={`url(#gradient-${index})`}
                        strokeWidth="6"
                        strokeDasharray={circle.circumference}
                        strokeDashoffset={circle.circumference - circle.progress}
                        strokeLinecap="round"
                        className="transition-all duration-1000 ease-out"
                      />
                    </svg>
                    {/* Icon and score */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <div className="text-[#2d4900] dark:text-foreground mb-0.5">{component.icon}</div>
                      <span className="text-xs font-bold" style={{ color: getScoreColor(component.value) }}>
                        {Math.round(component.value)}
                      </span>
                    </div>
                  </div>
                  {/* Label */}
                  <p className="text-xs text-center font-medium text-muted-foreground leading-tight">
                    {component.name}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
