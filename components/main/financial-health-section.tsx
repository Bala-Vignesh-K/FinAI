"use client"

import type React from "react"
import { useState } from "react"

import { Card, CardContent } from "@/components/ui/card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Activity,
  Shield,
  TrendingUp,
  Wallet,
  Heart,
  Brain,
  Info,
  ShoppingCart,
  PieChart,
  Users,
  ChevronDown,
} from "lucide-react"

interface ComponentScore {
  name: string
  value: number
  icon: React.ReactNode
  color: string
}

interface Recommendation {
  title: string
  category: string
  priority: string
  timeline: string
  specific_steps: string[]
  expected_impact: string
  score_lift_numeric?: number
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
    spending_patterns?: number
    budget_management?: number
    family_life_context?: number
  }
  recommendations?: Recommendation[]
}

export function FinancialHealthSection({
  overallScore,
  componentScores,
  recommendations = [],
}: FinancialHealthSectionProps) {
  const [openInfoPopover, setOpenInfoPopover] = useState<number | null>(null)
  const [openRecommendationPopover, setOpenRecommendationPopover] = useState<number | null>(null)
  const [isExpanded, setIsExpanded] = useState(false)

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
    "Spending patterns":
      "How well do you manage your spending habits? This tracks your discretionary spending, impulse purchases, and overall spending discipline.",
    "Budget management":
      "How effectively do you plan and stick to your budget? This measures your ability to allocate funds wisely and control expenses.",
    "Family-life context":
      "How well are you planning for your family's financial future? This includes dependent care, education planning, and family protection strategies.",
  }

  const categoryToComponentMap: Record<string, string> = {
    tax: "Tax planning",
    emergency: "Emergency fund",
    debt: "Debt management",
    investment: "Investment health",
    insurance: "Insurance coverage",
    behavioral: "Behavioural health",
    budgeting: "Budget management",
    spending: "Spending patterns",
    family: "Family-life context",
  }

  const getRecommendationForComponent = (componentName: string): Recommendation | undefined => {
    return recommendations.find((rec) => {
      const mappedName = categoryToComponentMap[rec.category]
      return mappedName === componentName
    })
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
    {
      name: "Spending patterns",
      value: componentScores.spending_patterns || 0,
      icon: <ShoppingCart className="h-4 w-4" />,
      color: "from-pink-500 to-pink-600",
    },
    {
      name: "Budget management",
      value: componentScores.budget_management || 0,
      icon: <PieChart className="h-4 w-4" />,
      color: "from-indigo-500 to-indigo-600",
    },
    {
      name: "Family-life context",
      value: componentScores.family_life_context || 0,
      icon: <Users className="h-4 w-4" />,
      color: "from-teal-500 to-teal-600",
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

          <div className="flex flex-col items-center gap-3">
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

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-[#2d4900]/10 dark:hover:bg-[#bbbda0]/10 transition-colors focus:outline-none focus:ring-2 focus:ring-[#2d4900] dark:focus:ring-[#bbbda0]"
              aria-label={isExpanded ? "Collapse details" : "Expand details"}
            >
              <ChevronDown
                className={`h-6 w-6 text-[#2d4900] transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`}
              />
            </button>
          </div>

          <div
            className={`grid grid-cols-3 gap-3 transition-all duration-300 ease-in-out overflow-hidden ${
              isExpanded ? "opacity-100 max-h-[1000px]" : "opacity-0 max-h-0"
            }`}
          >
            {components.map((component, index) => {
              const circle = getCircleProgress(component.value, subRadius)
              const recommendation = getRecommendationForComponent(component.name)

              return (
                <div key={index} className="flex flex-col items-center space-y-2">
                  <Popover
                    open={openRecommendationPopover === index}
                    onOpenChange={(open) => setOpenRecommendationPopover(open ? index : null)}
                  >
                    <PopoverTrigger asChild>
                      <button
                        className="relative focus:outline-none focus:ring-2 focus:ring-[#2d4900] dark:focus:ring-[#bbbda0] rounded-full transition-all hover:scale-105"
                        disabled={!recommendation}
                      >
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
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <div className="text-[#2d4900] dark:text-foreground mb-0.5">{component.icon}</div>
                          <span className="text-xs font-bold" style={{ color: getScoreColor(component.value) }}>
                            {Math.round(component.value)}
                          </span>
                        </div>
                      </button>
                    </PopoverTrigger>
                    {recommendation && (
                      <PopoverContent
                        className="w-72 p-4 bg-[#e7e8da] dark:bg-[#0A0A0A] border-[#bbbda0]/30 text-foreground"
                        align="center"
                        side="top"
                        onInteractOutside={() => setOpenRecommendationPopover(null)}
                      >
                        <div className="space-y-3">
                          <h4 className="font-semibold text-sm text-[#2d4900] dark:text-[#bbbda0]">
                            How should you increase the score?
                          </h4>

                          <div className="space-y-2">
                            <p className="text-xs font-medium">{recommendation.title}</p>

                            <div className="space-y-1">
                              <p className="text-xs font-medium text-muted-foreground">Steps to take:</p>
                              <ul className="list-disc list-inside space-y-1">
                                {recommendation.specific_steps.map((step, idx) => (
                                  <li key={idx} className="text-xs text-foreground/90">
                                    {step}
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="flex items-center gap-2 text-xs">
                              <span
                                className={`px-2 py-0.5 rounded-full font-medium ${
                                  recommendation.priority === "HIGH"
                                    ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
                                    : recommendation.priority === "MEDIUM"
                                      ? "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400"
                                      : "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
                                }`}
                              >
                                {recommendation.priority}
                              </span>
                              <span className="text-muted-foreground">Timeline: {recommendation.timeline}</span>
                            </div>

                            <div className="pt-2 border-t border-[#bbbda0]/30">
                              <p className="text-xs">
                                <span className="font-medium text-[#2d4900] dark:text-[#bbbda0]">
                                  Expected Impact:{" "}
                                </span>
                                <span className="text-foreground/90">
                                  {recommendation.expected_impact}
                                  {recommendation.score_lift_numeric &&
                                    ` - This could improve your overall financial score by approximately ${recommendation.score_lift_numeric} points.`}
                                </span>
                              </p>
                            </div>
                          </div>
                        </div>
                      </PopoverContent>
                    )}
                  </Popover>

                  <div className="flex items-center gap-1">
                    <p className="text-xs text-center font-medium text-muted-foreground leading-tight">
                      {component.name}
                    </p>
                    <Popover
                      open={openInfoPopover === index}
                      onOpenChange={(open) => setOpenInfoPopover(open ? index : null)}
                    >
                      <PopoverTrigger asChild>
                        <button
                          className="text-[#2d4900] dark:text-[#bbbda0] hover:text-[#2d4900]/80 dark:hover:text-[#bbbda0]/80 transition-colors"
                          onClick={(e) => {
                            e.stopPropagation()
                            setOpenInfoPopover(openInfoPopover === index ? null : index)
                          }}
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-64 p-3 bg-[#e7e8da] dark:bg-[#0A0A0A] border-[#bbbda0] text-foreground"
                        align="center"
                        side="top"
                        onInteractOutside={() => setOpenInfoPopover(null)}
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
