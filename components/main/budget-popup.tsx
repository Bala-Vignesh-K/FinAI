"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Wallet, Target, Settings } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface BudgetPopupProps {
  isOpen: boolean
  onClose: () => void
  userId: string | null
}

interface UserBudgets {
  monthly_budgets?: Record<string, number>
  total_monthly_budget?: number
  budget_period?: string
  conservativeness_level?: string
}

export function BudgetPopup({ isOpen, onClose, userId }: BudgetPopupProps) {
  const [budgetData, setBudgetData] = useState<UserBudgets | null>(null)
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    if (isOpen && userId) {
      fetchBudgetData()
    }
  }, [isOpen, userId])

  const fetchBudgetData = async () => {
    if (!userId) return

    setLoading(true)
    try {
      const { data, error } = await supabase.from("user_state").select("user_budgets").eq("user_id", userId).single()

      if (error) {
        console.error("Error fetching budget data:", error)
        return
      }

      setBudgetData(data?.user_budgets || null)
    } catch (error) {
      console.error("Error in fetchBudgetData:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatCategoryName = (category: string) => {
    return category.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    }).format(amount)
  }

  const handleChangeBudgets = () => {
    onClose()
    router.push("/moneypal")
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm max-w-xs mx-auto rounded-xl border-0 bg-background/95 backdrop-blur-sm max-h-[80vh]">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <DialogTitle className="text-lg font-bold cred-heading">Budget Overview</DialogTitle>
        </DialogHeader>

        <div className="overflow-y-auto max-h-[60vh] pr-2">
          {loading ? (
            <div className="flex items-center justify-center py-6">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : budgetData ? (
            <div className="space-y-3">
              {budgetData.total_monthly_budget && (
                <Card className="cred-card border-green-200 dark:border-green-800">
                  <CardContent className="p-3">
                    <div className="flex items-center space-x-2">
                      <div className="p-1.5 bg-green-100 dark:bg-green-900/30 rounded-lg">
                        <Target className="h-3 w-3 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Total Monthly Budget</p>
                        <p className="text-sm font-bold text-green-600 dark:text-green-400">
                          {formatCurrency(budgetData.total_monthly_budget)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {budgetData.monthly_budgets && Object.keys(budgetData.monthly_budgets).length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Monthly Budgets</h3>
                  {Object.entries(budgetData.monthly_budgets).map(([category, amount]) => (
                    <Card key={category} className="cred-card border-blue-200 dark:border-blue-800">
                      <CardContent className="p-2.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <div className="p-1 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                              <Wallet className="h-2.5 w-2.5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <p className="text-xs font-medium">{formatCategoryName(category)}</p>
                          </div>
                          <p className="text-xs font-bold text-blue-600 dark:text-blue-400">{formatCurrency(amount)}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="p-2 bg-muted/20 rounded-full w-fit mx-auto mb-3">
                <Wallet className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">No budget data available yet.</p>
              <p className="text-xs text-muted-foreground mt-1">Set up your budgets to see your overview here.</p>
            </div>
          )}
        </div>

        {budgetData && (
          <div className="pt-3 border-t">
            <Button onClick={handleChangeBudgets} className="w-full text-sm py-2 bg-primary hover:bg-primary/90">
              <Settings className="h-3 w-3 mr-1" />
              Change your budgets here
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
