"use client"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Target, MoreHorizontal, AlertCircle } from "lucide-react"

const CATEGORY_ICONS = {
  // Define your category icons here
}

const BudgetsSection = ({ budgets, onViewAll }) => {
  return (
    <Card className="cred-card border-[#bbbda0]">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold cred-heading flex items-center gap-2">
          <div className="p-2 bg-[#2d4900]/10 dark:bg-purple-500/20 rounded-lg">
            <Target className="h-4 w-4 text-[#2d4900] dark:text-purple-400" />
          </div>
          Budgets
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          className="text-[#2d4900] hover:text-[#2d4900]/80 dark:text-purple-400 dark:hover:text-purple-300"
          onClick={onViewAll}
        >
          View Budgets
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {budgets.length > 0 ? (
          budgets.map((budget) => {
            const IconComponent = CATEGORY_ICONS[budget.category] || MoreHorizontal
            const percentage = budget.limit > 0 ? (budget.spent / budget.limit) * 100 : 0
            const isOverBudget = percentage > 100

            return (
              <div key={budget.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 bg-[#2d4900]/10 dark:bg-purple-500/20 rounded-lg">
                      <IconComponent className="h-3.5 w-3.5 text-[#2d4900] dark:text-purple-400" />
                    </div>
                    <span className="text-sm font-medium text-[#2d4900] dark:text-foreground">{budget.category}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-[#2d4900] dark:text-foreground">
                      ₹{budget.spent.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-muted-foreground">of ₹{budget.limit.toLocaleString("en-IN")}</p>
                  </div>
                </div>
                <div className="relative">
                  <div className="bg-[#bbbda0]/30 dark:bg-muted rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ease-out ${
                        isOverBudget ? "bg-red-500 dark:bg-red-400" : "bg-[#2d4900] dark:bg-purple-500"
                      }`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>
                  {isOverBudget && (
                    <div className="absolute -top-1 right-0">
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {isOverBudget ? (
                    <span className="text-red-500 font-medium">
                      Over budget by ₹{(budget.spent - budget.limit).toLocaleString("en-IN")}
                    </span>
                  ) : (
                    `₹${(budget.limit - budget.spent).toLocaleString("en-IN")} remaining`
                  )}
                </p>
              </div>
            )
          })
        ) : (
          <div className="text-center py-6 text-muted-foreground">
            <p className="text-sm">No budgets set for this month</p>
            <Button variant="link" size="sm" className="text-[#2d4900] dark:text-purple-400 mt-2" onClick={onViewAll}>
              Create your first budget
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default BudgetsSection
