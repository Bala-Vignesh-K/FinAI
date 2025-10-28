"use client"

import type React from "react"
import { useState } from "react"

import { Card, CardContent } from "@/components/ui/card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Activity, Shield, TrendingUp, Wallet, Heart, Brain, Info } from "lucide-react"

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
  const [openPopover, setOpenPopover] = useState<number | null>(null)

  const componentDescriptions = {
    "Tax planning":
      "Are you maximizing your tax savings (like using Section 80C/80D) and filing returns correctly? Smart tax planning keeps more of your hard-earned money with you.",
    "Emergency fund":
      "How long can your savings cover your necessary expenses if your income stops? This measures the strength of your financial safety net, including if funds are accessible in an emergency.",
    "Debt management":
      "How well are you managing your loans, EMIs, and credit cards? This covers your debt-to-income ratio, borrowing habits, and payment discipline—lower debt and timely payments mean higher financial health.",
    "Investment health":
      "Are you investing regularly, across different assets, and in line with your risk appetite? This score looks at how consistently you invest, diversify, and grow your money.",
    "Insurance coverage":
      "Are you and your family protected from life's unexpected events? This checks if you have the right health and life insurance to safeguard your loved ones' financial future.",
    "Behavioural health":
      "How proactive and disciplined are you in planning, budgeting, and making financial decisions? This area rewards regular tracking, learning, and positive money habits.",
  }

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
    if (score >= 76) return "#22c55e" // green
    if (score >= 51) return "#eab308" // yellow
    if (score >= 26) return "#f59e0b" // orange
    return "#ef4444" // red
  }

  const getScoreGradient = (score: number) => {
    if (score >= 76) return "from-green-500 via-green-400 to-green-300"
    if (score >= 51) return "from-yellow-500 via-yellow-400 to-yellow-300"
    if (score >= 26) return "from-orange-500 via-orange-400 to-yellow-300"
    return "from-red-500 via-orange-400 to-yellow-300"
  }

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
          <div>
            <h3 className="text-lg font-bold">Financial Health</h3>
            <p className="text-sm text-muted-foreground">Your overall financial wellness score</p>
          </div>

          <div className="flex justify-center">
            <div className="relative">
              <svg className="w-48 h-48 transform -rotate-90" viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r={mainRadius}
                  fill="none"
                  className="stroke-muted-foreground/20"
                  strokeWidth="12"
                />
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
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold" style={{ color: getScoreColor(overallScore) }}>
                  {Math.round(overallScore)}
                </span>
                <span className="text-sm text-muted-foreground mt-1">Overall Score</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {components.map((component, index) => {
              const circle = getCircleProgress(component.value, subRadius)
              return (
                <div key={index} className="flex flex-col items-center space-y-2">
                  <div className="relative">
                    <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 64 64">
                      <circle
                        cx="32"
                        cy="32"
                        r={subRadius}
                        fill="none"
                        className="stroke-muted-foreground/20"
                        strokeWidth="6"
                      />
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
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <div className="text-[#2d4900] dark:text-foreground mb-0.5">{component.icon}</div>
                      <span className="text-xs font-bold" style={{ color: getScoreColor(component.value) }}>
                        {Math.round(component.value)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <p className="text-xs text-center font-medium text-muted-foreground leading-tight">
                      {component.name}
                    </p>
                    <Popover open={openPopover === index} onOpenChange={(open) => setOpenPopover(open ? index : null)}>
                      <PopoverTrigger asChild>
                        <button
                          className="text-[#2d4900] dark:text-[#bbbda0] hover:text-[#2d4900]/80 dark:hover:text-[#bbbda0]/80 transition-colors"
                          onClick={(e) => {
                            e.stopPropagation()
                            setOpenPopover(openPopover === index ? null : index)
                          }}
                        >
                          <Info className="h-3 w-3" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-64 p-3 bg-[#e7e8da] dark:bg-[#0A0A0A] border-[#bbbda0] text-foreground"
                        align="center"
                        side="top"
                        onInteractOutside={() => setOpenPopover(null)}
                      >
                        <p className="text-xs leading-relaxed">
                          {componentDescriptions[component.name as keyof typeof componentDescriptions]}
                        </p>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
