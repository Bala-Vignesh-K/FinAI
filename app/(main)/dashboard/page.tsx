"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { Banknote, Target, ArrowDownCircle, Bot, Clock, Mail, TrendingUp, TrendingDown, CreditCard } from "lucide-react"
import { DashboardHeader } from "@/components/main/dashboard-header"
import OnboardingBanner from "@/components/main/onboarding-banner"
import { FinancialHealthSection } from "@/components/main/financial-health-section"
import { SpendingSummary } from "@/components/main/spending-summary"
import { createClient } from "@/lib/supabase/client"
import { getGoalIconAndColor } from "@/utils/goal-icon-mapper"
import { useRouter } from "next/navigation"
import type React from "react"
import { GmailIntegrationPopup } from "@/components/main/gmail-integration-popup"
import { useEmailProcessingMonitor } from "@/hooks/use-email-processing-monitor"
import { useNudgeMonitor } from "@/hooks/use-nudge-monitor"
import { usePushNotifications } from "@/hooks/use-push-notifications"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"
import { SubscriptionsPopup } from "@/components/main/subscriptions-popup"
// import { NotificationTest } from "@/components/notification-test"

interface RecentExpense {
  id: string
  category: string
  amount: number
  direction: "debit" | "credit"
  account_last4?: string
  card_last4?: string
  date: string
}

interface Goal {
  id: string
  name: string
  current_amount: number
  target_amount: number
  icon: React.ReactNode
  card_type: string
  progress: number
}

interface BankAccount {
  id: string
  bank_name: string
  account_type: "bank_account" | "credit_card" | "debit_card"
  balance: number | null
  account_number_last4?: string
  credit_card_last4?: string
  debit_card_last4?: string
}

interface SubscriptionStats {
  active_subscriptions: number
  monthly_cost: number
  annual_cost: number
  total_subscriptions: number
}

interface Subscription {
  id: string
  merchant: string
  amount: number
  next_date: string
  last_use_date: string
  bank_name: string
  account_last4: string
  cadence: string
  currency: string
}

interface GoalAllocation {
  id: string
  name: string
  monthly_allocation: number
  target_amount: number
  current_amount: number
  due_date: string
}

interface PartialAllocationState {
  goalId: string | null
  isOpen: false
  amount: ""
}

export default function DashboardPage() {
  const [recentExpenses, setRecentExpenses] = useState<RecentExpense[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [userCreatedAt, setUserCreatedAt] = useState<string | null>(null)
  const [isNewUser, setIsNewUser] = useState(false)
  const [pastEmailsRead, setPastEmailsRead] = useState(false)
  const [goals, setGoals] = useState<Goal[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [loadingAccounts, setLoadingAccounts] = useState(true)
  const [activeCardIndex, setActiveCardIndex] = useState(0)
  const [isAutoAdvancing, setIsAutoAdvancing] = useState(true)

  // Initialize push notifications for FCM token refresh
  const pushNotifications = usePushNotifications()
  const [totalDebit, setTotalDebit] = useState(0)
  const [totalCredit, setTotalCredit] = useState(0)
  const [showGmailPopup, setShowGmailPopup] = useState(false)
  const [gmailIntegrationComplete, setGmailIntegrationComplete] = useState(true)
  const [oauthSuccessState, setOauthSuccessState] = useState(false)
  const [hasRequestedPermission, setHasRequestedPermission] = useState(false)
  const [subscriptionStats, setSubscriptionStats] = useState<SubscriptionStats | null>(null)
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [loadingSubscriptions, setLoadingSubscriptions] = useState(false)
  const [showSubscriptionsPopup, setShowSubscriptionsPopup] = useState(false)
  const [goalAllocations, setGoalAllocations] = useState<GoalAllocation[]>([])
  const [hasAnyGoals, setHasAnyGoals] = useState(false)
  const [partialAllocation, setPartialAllocation] = useState<PartialAllocationState>({
    goalId: null,
    isOpen: false,
    amount: "",
  })
  const [isUpdatingGoal, setIsUpdatingGoal] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  const [financialHealth, setFinancialHealth] = useState<{
    overall_score: number
    component_scores: {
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
    recommendations?: Array<{
      title: string
      category: string
      priority: string
      timeline: string
      specific_steps: string[]
      expected_impact: string
      score_lift_numeric?: number
    }>
  } | null>(null)
  const [showFinancialHealth, setShowFinancialHealth] = useState(false)

  useEmailProcessingMonitor(userId)
  useNudgeMonitor(userId)

  const fetchRecentExpenses = async (currentUserId: string) => {
    const { data, error } = await supabase
      .from("expenses")
      .select("id, category, amount, direction, account_last4, card_last4, date")
      .eq("user_id", currentUserId)
      .order("date", { ascending: false })
      .limit(4)

    if (error) {
      console.error("Error fetching recent expenses:", error)
      return
    }

    if (data) {
      setRecentExpenses(data)
    }
  }

  const fetchWeeklyTransactions = async (currentUserId: string) => {
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const sevenDaysAgoString = sevenDaysAgo.toISOString().split("T")[0]

    const { data, error } = await supabase
      .from("expenses")
      .select("amount, direction")
      .eq("user_id", currentUserId)
      .gte("date", sevenDaysAgoString)

    if (error) {
      console.error("Error fetching weekly transactions:", error)
      return
    }

    if (data) {
      let debitTotal = 0
      let creditTotal = 0

      data.forEach((transaction) => {
        if (transaction.direction.toUpperCase() === "DEBIT") {
          debitTotal += transaction.amount
        } else if (transaction.direction.toUpperCase() === "CREDIT") {
          creditTotal += transaction.amount
        }
      })

      setTotalDebit(debitTotal)
      setTotalCredit(creditTotal)
    }
  }

  const checkIfNewUser = (createdAt: string) => {
    const userCreationDate = new Date(createdAt)
    const now = new Date()
    const hoursSinceCreation = (now.getTime() - userCreationDate.getTime()) / (1000 * 60 * 60)

    // Consider user "new" if they created account within last 24 hours
    return hoursSinceCreation < 24
  }

  const fetchGoals = async (currentUserId: string) => {
    try {
      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .eq("user_id", currentUserId)
        .order("updated_at", { ascending: false })
        .limit(2)

      if (error) {
        throw error
      }

      const mappedGoals: Goal[] = data.map((goal, index) => {
        const { icon, card_type } = getGoalIconAndColor(goal.name, index)
        return {
          id: goal.id,
          name: goal.name,
          current_amount: goal.current_amount,
          target_amount: goal.target_amount,
          progress: goal.target_amount > 0 ? (goal.current_amount / goal.target_amount) * 100 : 0,
          icon,
          card_type,
        }
      })
      setGoals(mappedGoals)
    } catch (error) {
      console.error("Error in fetchGoals:", error)
    }
  }

  const fetchBankAccounts = useCallback(
    async (currentUserId: string) => {
      setLoadingAccounts(true)
      try {
        const { data, error } = await supabase
          .from("bank_accounts")
          .select("id, bank_name, account_type, balance, account_number_last4, credit_card_last4, debit_card_last4")
          .eq("user_id", currentUserId)
          .order("created_at", { ascending: true })

        if (error) {
          throw error
        }
        setBankAccounts(data || [])
      } catch (error) {
        console.error("Error fetching bank accounts:", error)
      } finally {
        setLoadingAccounts(false)
      }
    },
    [supabase],
  )

  const fetchPastEmailsReadStatus = async (currentUserId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_profiles")
        .select("past_emails_read")
        .eq("user_id", currentUserId)
        .single()

      if (error) {
        console.error("Error fetching past_emails_read status:", error)
        return
      }

      if (data) {
        setPastEmailsRead(data.past_emails_read || false)
      }
    } catch (error) {
      console.error("Error in fetchPastEmailsReadStatus:", error)
    }
  }

  const checkGmailIntegration = async (currentUserId: string) => {
    try {
      const { data: userState, error: userStateError } = await supabase
        .from("user_state")
        .select("user_preferences")
        .eq("user_id", currentUserId)
        .single()

      const hidePopup = !userStateError && userState?.user_preferences?.hideGmailIntegrationPopup

      const { data, error } = await supabase
        .from("user_credentials")
        .select("scope, access_token, refresh_token")
        .eq("user_id", currentUserId)
        .eq("provider", "gmail")

      if (error || !data || data.length === 0) {
        setGmailIntegrationComplete(false)
        setShowGmailPopup(!hidePopup)
        return
      }

      const requiredScopes = [
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/userinfo.email",
        "openid",
      ]

      // Check if ANY of the Gmail accounts has valid credentials
      const hasValidGmail = data.some((credential) => {
        const grantedScopes = credential.scope ? credential.scope.split(" ").filter((scope) => scope.trim() !== "") : []
        const hasAllRequiredScopes = requiredScopes.every((requiredScope) => grantedScopes.includes(requiredScope))
        const hasValidTokens =
          credential.access_token &&
          credential.access_token !== "" &&
          credential.refresh_token &&
          credential.refresh_token !== ""
        return hasAllRequiredScopes && hasValidTokens
      })

      if (!hasValidGmail) {
        setGmailIntegrationComplete(false)
        setShowGmailPopup(!hidePopup)
      } else {
        setGmailIntegrationComplete(true)
        setShowGmailPopup(false)
      }
    } catch (error) {
      console.error("Error checking Gmail integration:", error)
      setGmailIntegrationComplete(false)
      setShowGmailPopup(true)
    }
  }

  const checkFinancialHealth = async (currentUserId: string) => {
    try {
      const { data: userState, error } = await supabase
        .from("user_state")
        .select("financial_baselines")
        .eq("user_id", currentUserId)
        .single()

      if (error || !userState?.financial_baselines) {
        setShowFinancialHealth(false)
        return
      }

      const baselines = userState.financial_baselines

      // Check if financial_health exists and has overall_score
      if (
        baselines.financial_health &&
        typeof baselines.financial_health.overall_score === "number" &&
        baselines.financial_health.component_scores
      ) {
        setFinancialHealth({
          overall_score: baselines.financial_health.overall_score,
          component_scores: baselines.financial_health.component_scores,
          recommendations: baselines.recommendations || [],
        })
        setShowFinancialHealth(true)
      } else {
        setShowFinancialHealth(false)
      }
    } catch (error) {
      console.error("Error checking financial health:", error)
      setShowFinancialHealth(false)
    }
  }

  // Auto-advance cards every 5 seconds
  useEffect(() => {
    if (!isAutoAdvancing || bankAccounts.length <= 1) return

    const interval = setInterval(() => {
      setActiveCardIndex((prev) => (prev + 1) % bankAccounts.length)
    }, 5000)

    return () => clearInterval(interval)
  }, [bankAccounts.length, isAutoAdvancing])

  // Monitor FCM token status
  useEffect(() => {
    if (pushNotifications.isSupported) {
      console.log("FCM Token Status:", {
        isRegistered: pushNotifications.isRegistered,
        token: pushNotifications.token ? `${pushNotifications.token.substring(0, 20)}...` : null,
        error: pushNotifications.error,
      })
    }
  }, [pushNotifications.isRegistered, pushNotifications.token, pushNotifications.error])

  const handleCardClick = (index: number) => {
    setActiveCardIndex(index)
    setIsAutoAdvancing(false)
    // Resume auto-advance after 10 seconds of inactivity
    setTimeout(() => setIsAutoAdvancing(true), 10000)
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0]
    const startX = touch.clientX

    const handleTouchEnd = (endEvent: TouchEvent) => {
      const endTouch = endEvent.changedTouches[0]
      const endX = endTouch.clientX
      const diff = startX - endX

      if (Math.abs(diff) > 50) {
        // Minimum swipe distance
        if (diff > 0 && activeCardIndex < bankAccounts.length - 1) {
          // Swipe left - next card
          setActiveCardIndex(activeCardIndex + 1)
        } else if (diff < 0 && activeCardIndex > 0) {
          // Swipe right - previous card
          setActiveCardIndex(activeCardIndex - 1)
        }
        setIsAutoAdvancing(false)
        setTimeout(() => setIsAutoAdvancing(true), 10000)
      }

      document.removeEventListener("touchend", handleTouchEnd)
    }

    document.addEventListener("touchend", handleTouchEnd)
  }

  const fetchSubscriptionStats = async (currentUserId: string) => {
    try {
      const { data, error } = await supabase
        .from("subscription_stats")
        .select("active_subscriptions, monthly_cost, annual_cost, total_subscriptions")
        .eq("user_id", currentUserId)
        .maybeSingle()

      if (error) {
        console.error("Error fetching subscription stats:", error)
        return
      }

      if (data) {
        setSubscriptionStats(data)
      } else {
        // Set default values if no subscription stats exist for this user
        setSubscriptionStats({
          active_subscriptions: 0,
          monthly_cost: 0,
          annual_cost: 0,
          total_subscriptions: 0,
        })
      }
    } catch (error) {
      console.error("Error in fetchSubscriptionStats:", error)
    }
  }

  const fetchSubscriptions = async (currentUserId: string) => {
    setLoadingSubscriptions(true)
    try {
      const { data, error } = await supabase
        .from("subscriptions")
        .select("id, merchant, amount, next_date, last_use_date, bank_name, account_last4, cadence, currency")
        .eq("user_id", currentUserId)
        .order("next_date", { ascending: true })

      if (error) {
        console.error("Error fetching subscriptions:", error)
        return
      }

      if (data) {
        setSubscriptions(data)
      }
    } catch (error) {
      console.error("Error in fetchSubscriptions:", error)
    } finally {
      setLoadingSubscriptions(false)
    }
  }

  const fetchGoalAllocations = useCallback(async () => {
    if (!userId) return

    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from("goals")
        .select("id, name, target_amount, current_amount, due_date, payments_complete")
        .eq("user_id", userId)
        .eq("status", "active")

      if (error) {
        console.error("Error fetching goal allocations:", error)
        return
      }

      setHasAnyGoals(data.length > 0)

      const currentMonth = new Date().toISOString().slice(0, 7) // YYYY-MM format

      const allocations: GoalAllocation[] = data
        .map((goal) => {
          const monthsToGoal = calculateMonthsToGoal(goal.due_date)
          return {
            id: goal.id,
            name: goal.name,
            monthly_allocation: Math.round((goal.target_amount - goal.current_amount) / monthsToGoal),
            target_amount: goal.target_amount,
            current_amount: goal.current_amount,
            due_date: goal.due_date,
          }
        })
        .filter((goal) => {
          // Only show goals that need allocation
          if (goal.monthly_allocation <= 0) return false

          const paymentsComplete = data.find((g) => g.id === goal.id)?.payments_complete
          if (paymentsComplete && Array.isArray(paymentsComplete)) {
            const hasCurrentMonthPayment = paymentsComplete.some(
              (payment: any) => payment.date && payment.date.startsWith(currentMonth),
            )
            if (hasCurrentMonthPayment) return false
          }

          return true
        })

      // Shuffle and take maximum 2 goals
      const shuffled = allocations.sort(() => Math.random() - 0.5)
      setGoalAllocations(shuffled.slice(0, 2))
    } catch (error) {
      console.error("Error fetching goal allocations:", error)
    }
  }, [userId])

  const handleGoalAllocation = async (goalId: string, amount: number) => {
    if (!userId || isUpdatingGoal) return

    setIsUpdatingGoal(true)
    try {
      const supabase = createClient()

      const { data: currentGoal, error: fetchError } = await supabase
        .from("goals")
        .select("current_amount, payments_complete")
        .eq("id", goalId)
        .eq("user_id", userId)
        .single()

      if (fetchError) throw fetchError

      const currentDate = new Date().toISOString().split("T")[0] // YYYY-MM-DD format
      const newPayment = {
        date: currentDate,
        amount: amount,
      }

      let existingPayments = []
      if (currentGoal.payments_complete && Array.isArray(currentGoal.payments_complete)) {
        existingPayments = currentGoal.payments_complete
      }

      const updatedPayments = [...existingPayments, newPayment]

      const { error: updateError } = await supabase
        .from("goals")
        .update({
          current_amount: currentGoal.current_amount + amount,
          payments_complete: updatedPayments,
          updated_at: new Date().toISOString(),
        })
        .eq("id", goalId)
        .eq("user_id", userId)

      if (updateError) throw updateError

      // Remove the goal from the list
      setGoalAllocations((prev) => prev.filter((goal) => goal.id !== goalId))

      // Close partial allocation modal if open
      setPartialAllocation({ goalId: null, isOpen: false, amount: "" })

      toast.success("Goal Updated", {
        description: "Your allocation has been recorded successfully!",
      })
    } catch (error) {
      console.error("Error updating goal:", error)
      toast.error("Error", {
        description: "Failed to update goal allocation. Please try again.",
      })
    } finally {
      setIsUpdatingGoal(false)
    }
  }

  const handlePartialSubmit = async () => {
    if (!partialAllocation.goalId || !partialAllocation.amount || isUpdatingGoal) return

    const amount = Number.parseFloat(partialAllocation.amount)
    if (amount <= 0) return

    setIsUpdatingGoal(true)
    try {
      const supabase = createClient()

      const { data: currentGoal, error: fetchError } = await supabase
        .from("goals")
        .select("current_amount, payments_complete")
        .eq("id", partialAllocation.goalId)
        .eq("user_id", userId)
        .single()

      if (fetchError) throw fetchError

      const currentDate = new Date().toISOString().split("T")[0] // YYYY-MM-DD format
      const newPayment = {
        date: currentDate,
        amount: amount,
      }

      let existingPayments = []
      if (currentGoal.payments_complete && Array.isArray(currentGoal.payments_complete)) {
        existingPayments = currentGoal.payments_complete
      }

      const updatedPayments = [...existingPayments, newPayment]

      const { error: updateError } = await supabase
        .from("goals")
        .update({
          current_amount: currentGoal.current_amount + amount,
          payments_complete: updatedPayments,
          updated_at: new Date().toISOString(),
        })
        .eq("id", partialAllocation.goalId)
        .eq("user_id", userId)

      if (updateError) throw updateError

      // Remove the goal from the list
      setGoalAllocations((prev) => prev.filter((goal) => goal.id !== partialAllocation.goalId))

      // Close partial allocation modal if open
      setPartialAllocation({ goalId: null, isOpen: false, amount: "" })

      toast.success("Goal Updated", {
        description: "Your partial allocation has been recorded successfully!",
      })
    } catch (error) {
      console.error("Error updating goal:", error)
      toast.error("Error", {
        description: "Failed to update goal allocation. Please try again.",
      })
    } finally {
      setIsUpdatingGoal(false)
    }
  }

  useEffect(() => {
    const initializeUser = async () => {
      try {
        const result = await getCurrentUser()

        if (result.error || !result.data?.user) {
          toast.error("Please log in to continue")
          return
        }

        const { user } = result.data
        if (user) {
          setUserId(user.id)
          setUserCreatedAt(user.created_at)
          setIsNewUser(checkIfNewUser(user.created_at))
          fetchPastEmailsReadStatus(user.id)
          fetchRecentExpenses(user.id)
          fetchGoals(user.id)
          fetchBankAccounts(user.id) // Fetch initial data
          fetchWeeklyTransactions(user.id) // Fetch weekly transaction data
          fetchSubscriptionStats(user.id)
          fetchGoalAllocations()
          checkGmailIntegration(user.id)
          checkFinancialHealth(user.id)

          try {
            await fetch("/api/log-login", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.JSON.stringify({
                user_id: user.id,
                page_visited: "dashboard",
              }),
            })
          } catch (error) {
            console.error("Error logging dashboard visit:", error)
          }

          // Note: Push notification permission is now handled by the PushNotificationsProvider
          setHasRequestedPermission(true)

          // Trigger FCM token refresh after dashboard is fully loaded
          setTimeout(() => {
            console.log("🔄 Dashboard loaded, triggering FCM token refresh...")
            if (pushNotifications.refreshToken) {
              pushNotifications.refreshToken()
            }
          }, 1000)
        }
      } catch (error) {
        console.error("Error initializing user:", error)
        toast.error("Please log in to continue")
      }
    }

    initializeUser()
  }, [hasRequestedPermission])

  const formatTransactionDate = (dateString: string) => {
    const transactionDate = new Date(dateString)
    const now = new Date()
    const diffInDays = Math.floor((now.getTime() - transactionDate.getTime()) / (1000 * 60 * 60 * 24))

    if (diffInDays === 0) {
      return "Today"
    } else if (diffInDays === 1) {
      return "Yesterday"
    } else if (diffInDays < 7) {
      return `${diffInDays} days ago`
    } else {
      return transactionDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: transactionDate.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
      })
    }
  }

  const getAccountInfo = (expense: RecentExpense) => {
    if (expense.account_last4) {
      return `Account •••• ${expense.account_last4}`
    } else if (expense.card_last4) {
      return `Card •••• ${expense.card_last4}`
    }
    return ""
  }

  const formatBalance = (account: BankAccount) => {
    if (account.account_type === "credit_card") {
      return (
        <div className="text-center">
          <div className="text-lg font-bold tracking-wide leading-tight">Credit limit feature</div>
          <div className="text-xs opacity-70 font-normal">coming soon</div>
        </div>
      )
    } else {
      return (
        <div className="text-center">
          <div className="text-lg font-bold tracking-wide leading-tight">Balance feature</div>
          <div className="text-xs opacity-70 font-normal">coming soon</div>
        </div>
      )
    }
  }

  const renderEmptyState = () => {
    if (isNewUser) {
      return (
        <div className="text-center py-8">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-[#2d4900]/10 dark:bg-blue-900/30 rounded-full">
              <Clock className="h-8 w-8 text-[#2d4900] dark:text-blue-400" />
            </div>
          </div>
          <h3 className="text-lg font-semibold mb-2">Processing Your Transactions</h3>
          <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
            We're analyzing your emails to extract transaction data. This process may take 1 - 2 mins to complete.
          </p>
          <div className="flex items-center justify-center space-x-2 text-xs text-muted-foreground">
            <Mail className="h-4 w-4" />
            <span>Email analysis in progress</span>
          </div>
        </div>
      )
    } else {
      return (
        <div className="text-center py-8">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-full">
              <ArrowDownCircle className="h-8 w-8 text-gray-400" />
            </div>
          </div>
          <h3 className="text-lg font-semibold mb-2">No Recent Transactions</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Your transactions will appear here once we process your email data.
          </p>
          <p className="text-xs text-muted-foreground">
            It may take 1 - 2 mins to process your transactions from email.
          </p>
        </div>
      )
    }
  }

  const renderAccountsEmptyState = () => {
    console.log("[v0] renderAccountsEmptyState - gmailIntegrationComplete:", gmailIntegrationComplete)
    console.log("[v0] renderAccountsEmptyState - pastEmailsRead:", pastEmailsRead)
    console.log("[v0] renderAccountsEmptyState - isNewUser:", isNewUser)

    if (!gmailIntegrationComplete) {
      // Gmail integration is incomplete
      return (
        <Card className="cred-card">
          <CardContent className="p-4">
            <div className="flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-3 bg-orange-500/20 rounded-full">
                <Mail className="h-4 w-4 text-orange-400" />
              </div>
              <div>
                <p className="font-semibold">Gmail Integration Incomplete</p>
                <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                  Navigate to the profile page and connect Gmail to auto-detect expenses and bank accounts.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )
    } else if (gmailIntegrationComplete && pastEmailsRead) {
      // Gmail is connected and past emails have been read, but no bank accounts found
      return (
        <Card className="cred-card">
          <CardContent className="p-4">
            <div className="flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-3 bg-gray-500/20 rounded-full">
                <Mail className="h-4 w-4 text-gray-400" />
              </div>
              <div>
                <p className="font-semibold">No Bank Alerts Found</p>
                <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                  We couldn't find any bank alert emails to auto-detect expenses and accounts. Make sure your bank sends
                  alerts to your connected Gmail account.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )
    } else if (isNewUser) {
      // Gmail is connected, processing emails
      return (
        <Card className="cred-card">
          <CardContent className="p-4">
            <div className="flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-3 bg-[#2d4900]/10 dark:bg-blue-500/20 rounded-full">
                <Clock className="h-4 w-4 text-[#2d4900] dark:text-blue-400" />
              </div>
              <div>
                <p className="font-semibold">Processing Your Account Details</p>
                <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                  We're analyzing your emails to extract your account details. This process may take 1 - 2 mins to
                  complete. In the meanwhile, talk to your Pal by clicking on 'Review your financial details'.
                </p>
                <div className="flex items-center justify-center space-x-2 text-xs text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>Email analysis in progress</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )
    } else {
      return (
        <Card className="cred-card">
          <CardContent className="p-4 text-center text-muted-foreground">No bank accounts linked yet.</CardContent>
        </Card>
      )
    }
  }

  const handleViewSubscriptions = () => {
    if (userId) {
      fetchSubscriptions(userId)
    }
    setShowSubscriptionsPopup(true)
  }

  const formatSubscriptionDate = (dateString: string | null) => {
    if (!dateString || dateString === null || dateString === "null") {
      return "Not available"
    }

    const date = new Date(dateString)

    // Check if the date is invalid (including Unix epoch)
    if (isNaN(date.getTime()) || date.getFullYear() === 1970) {
      return "Not available"
    }

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const calculateNextPaymentDate = (lastUsedDate: string | null) => {
    if (!lastUsedDate || lastUsedDate === null || lastUsedDate === "null") {
      return "Not available"
    }

    const lastUsed = new Date(lastUsedDate)

    // Check if the date is invalid (including Unix epoch)
    if (isNaN(lastUsed.getTime()) || lastUsed.getFullYear() === 1970) {
      return "Not available"
    }

    // Add 30 days to the last used date
    const nextPayment = new Date(lastUsed)
    nextPayment.setDate(nextPayment.getDate() + 30)

    return nextPayment.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const calculateMonthsToGoal = (dueDate: string): number => {
    const currentDate = new Date()
    const targetDate = new Date(dueDate)

    // Calculate the difference in months including the current month
    const yearDiff = targetDate.getFullYear() - currentDate.getFullYear()
    const monthDiff = targetDate.getMonth() - currentDate.getMonth()
    const totalMonths = yearDiff * 12 + monthDiff + 1 // +1 to include current month

    // Return at least 1 month if due date is in the past or current month
    return Math.max(1, totalMonths)
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <DashboardHeader />

      {/* FinAI Banner */}
      <div className="px-2 sm:px-4 pt-1 sm:pt-2 pb-0">
        <div className="notification-banner border-[#bbbda0] shadow-[0_2px_8px_rgba(187,189,160,0.3)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-[#2d4900]/10 rounded-full">
                <Bot className="h-4 w-4 text-[#2d4900]" />
              </div>
              <div>
                <p className="text-sm font-semibold">MoneyPal is here to help!</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">Click here to chat..</p>
              </div>
            </div>
            <Button
              size="sm"
              className="cred-button bg-[#2d4900] hover:bg-[#2d4900]/90 text-white px-3 py-1.5"
              onClick={() => router.push("/moneypal")}
            >
              Chat Now
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto p-2 sm:p-4 pt-2 space-y-4">
        {userId && (
          <>
            {showFinancialHealth && financialHealth ? (
              <FinancialHealthSection
                overallScore={financialHealth.overall_score}
                componentScores={financialHealth.component_scores}
                recommendations={financialHealth.recommendations}
              />
            ) : (
              <OnboardingBanner userId={userId} />
            )}
          </>
        )}

        {/* Push Notifications Test - removed for production */}

        {/* Spending Summary Section */}
        {userId && (
          <div className="space-y-3">
            <SpendingSummary userId={userId} />
          </div>
        )}

        {/* Your Accounts */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Your Accounts</h2>
          </div>

          {loadingAccounts ? (
            <div className="h-48">
              <div className="w-full h-44 rounded-2xl p-6 text-white shadow-xl bg-gradient-to-br from-slate-900 to-slate-800 border border-white/10">
                <div className="flex flex-col justify-center items-center h-full text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-4"></div>
                  <p className="text-lg font-semibold">Your balances are being fetched</p>
                  <p className="text-sm opacity-70">Please wait for a while</p>
                </div>
              </div>
            </div>
          ) : bankAccounts.length > 0 ? (
            <div className="space-y-6">
              <div
                className="relative cursor-pointer overflow-hidden"
                onTouchStart={handleTouchStart}
                style={{ height: "180px" }} // Reduced height from 200px to 180px to bring indicators closer
              >
                {bankAccounts.map((account, idx) => {
                  const cardStyles = [
                    "from-[#2d4900] via-[#2d4900] to-[#2d4900]",
                    "from-[#2d4900] via-[#2d4900] to-[#2d4900]",
                    "from-[#2d4900] via-[#2d4900] to-[#2d4900]",
                    "from-[#2d4900] via-[#2d4900] to-[#2d4900]",
                    "from-[#2d4900] via-[#2d4900] to-[#2d4900]",
                  ]
                  const cardStyle = cardStyles[idx % cardStyles.length]
                  const isActive = idx === activeCardIndex

                  // Horizontal stacking layout with increased width
                  let translateX = 0
                  let translateY = 0
                  let scale = 1
                  let zIndex = bankAccounts.length
                  let opacity = 1
                  let width = "100%"

                  if (isActive) {
                    // Active card - positioned on the left, increased width
                    translateX = 0
                    translateY = 0
                    scale = 1
                    zIndex = bankAccounts.length + 10
                    width = bankAccounts.length > 1 ? "85%" : "100%"
                  } else {
                    // Background cards - stacked to the right with visible edges, increased width
                    const position = (idx - activeCardIndex + bankAccounts.length) % bankAccounts.length
                    if (position === 0) {
                      // This is the active card case, handled above
                    } else {
                      // Stack cards to the right with visible left edges, increased horizontal offset
                      translateX = 70 + (position - 1) * 20 // Increased horizontal offset
                      translateY = (position - 1) * 5 // Slight vertical offset
                      scale = 0.9 - (position - 1) * 0.05
                      zIndex = bankAccounts.length - position
                      width = "80%" // Increased width for background cards
                      opacity = 0.8 - (position - 1) * 0.1
                    }
                  }

                  return (
                    <div
                      key={account.id}
                      className={`absolute h-44 rounded-2xl text-white shadow-2xl transition-all duration-700 ease-out bg-gradient-to-br ${cardStyle} border border-white/20`}
                      style={{
                        transform: `translateX(${translateX}px) translateY(${translateY}px) scale(${scale})`,
                        zIndex,
                        opacity,
                        width,
                        transformOrigin: "left center",
                      }}
                      onClick={() => handleCardClick(idx)}
                    >
                      <div className="relative h-full p-6 overflow-hidden">
                        {/* Background pattern */}
                        <div className="absolute inset-0 opacity-10">
                          <div className="absolute top-4 right-4 w-32 h-32 rounded-full border border-white/20"></div>
                          <div className="absolute bottom-4 left-4 w-24 h-24 rounded-full border border-white/10"></div>
                        </div>

                        <div className="relative flex flex-col justify-between h-full">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-bold text-base tracking-wide">{account.bank_name}</p>
                              <p className="text-xs opacity-80 mt-1 font-medium">
                                {account.account_type === "credit_card"
                                  ? "Credit Card"
                                  : account.account_type === "debit_card"
                                    ? "Debit Card"
                                    : "Savings Account"}
                              </p>
                            </div>
                            {isActive && (
                              <div className="p-2 bg-white/15 rounded-xl backdrop-blur-sm border border-white/20">
                                <Banknote className="w-5 h-5" />
                              </div>
                            )}
                          </div>

                          {isActive && (
                            <div className="space-y-2">
                              <div className="text-lg font-bold tracking-wide leading-tight">
                                {formatBalance(account)}
                              </div>
                              <div className="flex justify-between items-center">
                                <p className="text-xs font-mono tracking-widest opacity-90 font-semibold">
                                  ••••{" "}
                                  {account.account_type === "credit_card"
                                    ? account.credit_card_last4
                                    : account.account_type === "debit_card"
                                      ? account.debit_card_last4
                                      : account.account_number_last4}
                                </p>
                              </div>
                            </div>
                          )}

                          {!isActive && (
                            <div className="space-y-2">
                              <p className="text-sm font-mono tracking-widest opacity-90 font-semibold">
                                ••••{" "}
                                {account.account_type === "credit_card"
                                  ? account.credit_card_last4
                                  : account.account_type === "debit_card"
                                    ? account.debit_card_last4
                                    : account.account_number_last4}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Enhanced card indicators with proper spacing */}
              {bankAccounts.length > 1 && (
                <div className="flex justify-center space-x-2 pt-0">
                  {/* Reduced padding-top from pt-2 to pt-0 to minimize gap */}
                  {bankAccounts.map((_, idx) => (
                    <button
                      key={idx}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === activeCardIndex
                          ? "bg-primary w-8 shadow-lg"
                          : "bg-muted-foreground/30 w-2 hover:bg-muted-foreground/50"
                      }`}
                      onClick={() => handleCardClick(idx)}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            renderAccountsEmptyState()
          )}
        </div>

        {/* Weekly Transaction Summary */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Last 7 Days</h2>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={() => router.push("/expenses")}
            >
              view all transactions
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Card className="cred-card border-[#bbbda0] shadow-[0_2px_8px_rgba(187,189,160,0.3)]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
                      <Banknote className="h-4 w-4 text-red-600 dark:text-red-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Debit</p>
                      <p className="text-lg font-bold text-red-500">₹{totalDebit.toLocaleString("en-IN")}</p>
                    </div>
                  </div>
                  <TrendingUp className="h-4 w-4 text-red-500" />
                </div>
              </CardContent>
            </Card>

            <Card className="cred-card border-[#bbbda0] shadow-[0_2px_8px_rgba(187,189,160,0.3)]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                      <Banknote className="h-4 w-4 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Credit</p>
                      <p className="text-lg font-bold text-green-500">₹{totalCredit.toLocaleString("en-IN")}</p>
                    </div>
                  </div>
                  <TrendingDown className="h-4 w-4 text-green-500" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Goals Section */}
        <div
          className={`space-y-3 ${!subscriptionStats || subscriptionStats.active_subscriptions === 0 ? "pb-24" : ""}`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Your Goals</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => router.push("/goals")}>
              view all
            </Button>
          </div>

          <div className="space-y-3">
            {goalAllocations.length > 0 ? (
              goalAllocations.map((goal, index) => {
                const { icon, card_type } = getGoalIconAndColor(goal.name, index)

                return (
                  <div key={goal.id} className={`financial-card ${card_type}`}>
                    {/* Updated goal card background color to #e7e8da in dark theme */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-[#bbbda0] dark:bg-[#e7e8da] rounded-xl text-[#2d4900] [&_svg]:text-[#2d4900] [&_svg]:fill-[#2d4900]">
                            {icon}
                          </div>
                          <div>
                            <h3 className="font-semibold text-[#2d4900] dark:text-[#2d4900]">{goal.name}</h3>
                            <p className="text-sm text-[#2d4900]/70 dark:text-[#2d4900]/70">
                              Monthly allocation: ₹{goal.monthly_allocation.toLocaleString("en-IN")}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-[#2d4900]/60 dark:text-[#2d4900]/60">Target</p>
                          <p className="font-medium text-[#2d4900] dark:text-[#2d4900]">
                            ₹{goal.target_amount.toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <p className="text-sm text-[#2d4900]/90 dark:text-[#2d4900]/90">
                          Have you allocated ₹{goal.monthly_allocation.toLocaleString("en-IN")} for this goal this
                          month?
                        </p>

                        <div className="flex gap-2">
                          <Button
                            onClick={() => handleGoalAllocation(goal.id, goal.monthly_allocation)}
                            disabled={isUpdatingGoal}
                            className="flex-1 bg-[#fafafa] hover:bg-[#fafafa]/90 text-[#2d4900] border-white/20"
                          >
                            {isUpdatingGoal ? "Updating..." : "Yes"}
                          </Button>

                          <Button
                            onClick={() => setPartialAllocation({ goalId: goal.id, isOpen: true, amount: "" })}
                            disabled={isUpdatingGoal}
                            className="flex-1 bg-[#fafafa] hover:bg-[#fafafa]/90 text-[#2d4900] border-white/20"
                          >
                            Partially
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <Card className="cred-card">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="circular-icon w-10 h-10 bg-[#2d4900]/10">
                        <Target className="text-[#2d4900]" />
                      </div>
                      <div>
                        {hasAnyGoals ? (
                          <>
                            <p className="font-semibold">All Goals Up to Date</p>
                            <p className="text-sm text-muted-foreground">Great job on your allocations!</p>
                          </>
                        ) : (
                          <>
                            <p className="font-semibold">No Goals Created</p>
                            <p className="text-sm text-muted-foreground">Create your first goal to start saving!</p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {partialAllocation.isOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-sm">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold">Enter Partial Amount</h3>
                    <p className="text-sm text-muted-foreground">How much did you allocate for this goal?</p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-lg">₹</span>
                    <Input
                      type="number"
                      placeholder="0"
                      value={partialAllocation.amount}
                      onChange={(e) => setPartialAllocation((prev) => ({ ...prev, amount: e.target.value }))}
                      className="flex-1 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]"
                      autoFocus
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => setPartialAllocation({ goalId: null, isOpen: false, amount: "" })}
                      variant="outline"
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handlePartialSubmit}
                      disabled={
                        !partialAllocation.amount || Number.parseFloat(partialAllocation.amount) <= 0 || isUpdatingGoal
                      }
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                    >
                      {isUpdatingGoal ? "Updating..." : "✓ Confirm"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {subscriptionStats && subscriptionStats.active_subscriptions > 0 && (
          <div className="space-y-3 pb-24">
            <Card className="cred-card border-[#bbbda0] shadow-[0_2px_8px_rgba(187,189,160,0.3)]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-[#bbbda0] rounded-lg">
                      <CreditCard className="h-5 w-5 text-[#2d4900]" />
                    </div>
                    <div>
                      <p className="font-semibold">
                        You have {subscriptionStats.active_subscriptions} active subscription
                        {subscriptionStats.active_subscriptions !== 1 ? "s" : ""}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Monthly cost: ₹{subscriptionStats.monthly_cost?.toLocaleString("en-IN") || 0}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#2d4900] hover:text-[#2d4900]/80"
                    onClick={handleViewSubscriptions}
                  >
                    View All
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Gmail Integration Popup */}
      {userId && (
        <GmailIntegrationPopup
          isOpen={showGmailPopup}
          onClose={() => {
            setShowGmailPopup(false)
            setOauthSuccessState(false)
          }}
          userId={userId}
          initialSuccessState={oauthSuccessState}
        />
      )}

      {userId && (
        <SubscriptionsPopup
          isOpen={showSubscriptionsPopup}
          onClose={() => setShowSubscriptionsPopup(false)}
          subscriptions={subscriptions}
          userId={userId}
          onRefresh={() => fetchSubscriptions(userId)}
          loading={loadingSubscriptions}
        />
      )}
    </div>
  )
}
