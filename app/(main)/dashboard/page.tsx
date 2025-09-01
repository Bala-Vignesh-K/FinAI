"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Banknote, Target, ArrowDownCircle, Bot, Clock, Mail, TrendingUp, TrendingDown } from "lucide-react"
import { DashboardHeader } from "@/components/main/dashboard-header"
import OnboardingBanner from "@/components/main/onboarding-banner"
import { SpendingSummary } from "@/components/main/spending-summary"
import { createClient } from "@/lib/supabase/client"
import { getGoalIconAndColor } from "@/utils/goal-icon-mapper"
import { useRouter } from "next/navigation"
import type React from "react"
import { GmailIntegrationPopup } from "@/components/main/gmail-integration-popup"
import { useEmailProcessingMonitor } from "@/hooks/use-email-processing-monitor"
import { useNudgeMonitor } from "@/hooks/use-nudge-monitor"
import { notificationService } from "@/lib/notifications"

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
  const [totalDebit, setTotalDebit] = useState(0)
  const [totalCredit, setTotalCredit] = useState(0)
  const [showGmailPopup, setShowGmailPopup] = useState(false)
  const [gmailIntegrationComplete, setGmailIntegrationComplete] = useState(true)
  const [oauthSuccessState, setOauthSuccessState] = useState(false)
  const [hasRequestedPermission, setHasRequestedPermission] = useState(false)
  const supabase = createClient()
  const router = useRouter()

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

      if (!userStateError && userState?.user_preferences?.hideGmailIntegrationPopup) {
        // User has chosen to hide the popup
        setGmailIntegrationComplete(true)
        return
      }

      const { data, error } = await supabase
        .from("user_credentials")
        .select("scope, access_token, refresh_token")
        .eq("user_id", currentUserId)
        .eq("provider", "gmail")
        .single()

      if (error || !data) {
        // No Gmail credentials found
        setGmailIntegrationComplete(false)
        setShowGmailPopup(true)
        return
      }

      const requiredScopes = [
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/userinfo.email",
        "openid",
      ]

      // Split the stored scope by spaces and check if all required scopes are present
      const grantedScopes = data.scope ? data.scope.split(" ").filter((scope) => scope.trim() !== "") : []
      const hasAllRequiredScopes = requiredScopes.every((requiredScope) => grantedScopes.includes(requiredScope))

      const hasValidTokens =
        data.access_token && data.access_token !== "" && data.refresh_token && data.refresh_token !== ""

      if (!hasAllRequiredScopes || !hasValidTokens) {
        // Gmail integration is incomplete
        setGmailIntegrationComplete(false)
        setShowGmailPopup(true)
      } else {
        // Gmail integration is complete
        setGmailIntegrationComplete(true)
      }
    } catch (error) {
      console.error("Error checking Gmail integration:", error)
      // On error, assume integration is incomplete
      setGmailIntegrationComplete(false)
      setShowGmailPopup(true)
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

  useEffect(() => {
    const setupPage = async () => {
      const urlParams = new URLSearchParams(window.location.search)
      const oauthSuccess = urlParams.get("success") === "connected"

      if (oauthSuccess) {
        setGmailIntegrationComplete(true)
        setShowGmailPopup(true)
        setOauthSuccessState(true)

        // Clean up URL parameter
        const newUrl = window.location.pathname
        window.history.replaceState({}, "", newUrl)
      }

      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        setUserCreatedAt(user.created_at)
        setIsNewUser(checkIfNewUser(user.created_at))
        fetchPastEmailsReadStatus(user.id)
        fetchRecentExpenses(user.id)
        fetchGoals(user.id)
        fetchBankAccounts(user.id) // Fetch initial data
        fetchWeeklyTransactions(user.id) // Fetch weekly transaction data

        if (!hasRequestedPermission) {
          try {
            await notificationService.requestPermission()
            setHasRequestedPermission(true)
          } catch (error) {
            console.error("Failed to request notification permission:", error)
            setHasRequestedPermission(true) // Mark as requested even if failed
          }
        }

        if (!oauthSuccess) {
          await checkGmailIntegration(user.id)
        }

        const channel = supabase
          .channel(`bank_accounts_changes_for_${user.id}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "bank_accounts",
              filter: `user_id=eq.${user.id}`,
            },
            () => {
              // Refetch on any change
              fetchBankAccounts(user.id)
            },
          )
          .subscribe()

        return () => {
          supabase.removeChannel(channel)
        }
      } else {
        setLoadingAccounts(false)
      }
    }
    setupPage()
  }, [supabase, fetchBankAccounts, hasRequestedPermission])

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
    if (account.balance === null) {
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

    const formattedAmount = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    }).format(account.balance)

    return account.account_type === "credit_card"
      ? `Available Credit: ${formattedAmount}`
      : `Balance: ${formattedAmount}`
  }

  const renderEmptyState = () => {
    if (isNewUser) {
      return (
        <div className="text-center py-8">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
              <Clock className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <h3 className="text-lg font-semibold mb-2">Processing Your Transactions</h3>
          <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
            We're analyzing your emails to extract transaction data. This process may take 1 - 2 mins to
            complete.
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
    if (isNewUser) {
      return (
        <Card className="cred-card">
          <CardContent className="p-4">
            <div className="flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                <Clock className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="font-semibold">Processing Your Account Details</p>
                <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                  We're analyzing your emails to extract your account details. This process may take 1 - 2 mins to
                  complete. In the meanwhile, please click on 'Review your financial details' to finish your onboarding. 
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

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <DashboardHeader />

      {/* FinAI Banner */}
      <div className="px-2 sm:px-4 pt-1 sm:pt-2 pb-1">
        <div className="notification-banner">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-blue-500/20 rounded-full">
                <Bot className="h-4 w-4 text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-semibold">MoneyPal is here to help!</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">Click here to chat..</p>
              </div>
            </div>
            <Button
              size="sm"
              className="cred-button bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5"
              onClick={() => router.push("/finai")}
            >
              Chat Now
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto p-2 sm:p-4 space-y-4">
        {/* Onboarding Banner */}
        {userId && pastEmailsRead && <OnboardingBanner userId={userId} />}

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
                    "from-slate-900 via-slate-800 to-slate-900",
                    "from-blue-900 via-blue-800 to-blue-900",
                    "from-purple-900 via-purple-800 to-purple-900",
                    "from-emerald-900 via-emerald-800 to-emerald-900",
                    "from-orange-900 via-orange-800 to-orange-900",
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
              onClick={() => router.push("/insights")}
            >
              view all transactions
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Card className="cred-card">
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

            <Card className="cred-card">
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
        <div className="space-y-3 pb-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Your Goals</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => router.push("/goals")}>
              view all
            </Button>
          </div>

          <div className="grid gap-3">
            {goals.length > 0 ? (
              goals.map((goal) => (
                <div key={goal.id} className={`financial-card ${goal.card_type}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="p-3 bg-white/10 rounded-xl">{goal.icon}</div>
                      <div>
                        <h3 className="text-white font-semibold">{goal.name}</h3>
                        <p className="text-white/70 text-sm">
                          ₹{goal.current_amount.toLocaleString("en-IN")} of ₹
                          {goal.target_amount.toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                    <Badge className="bg-white/20 text-white border-0">{goal.progress.toFixed(0)}%</Badge>
                  </div>

                  <div className="mb-3">
                    <div className="bg-white/20 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-white h-full transition-all duration-500 ease-out rounded-full"
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="text-white/70 text-xs">
                      ₹{(goal.target_amount - goal.current_amount).toLocaleString("en-IN")} remaining
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <Card className="cred-card">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="circular-icon w-10 h-10">
                        <Target className="text-purple-400" />
                      </div>
                      <div>
                        <p className="font-semibold">No Goals Yet</p>
                        <p className="text-sm text-muted-foreground">Start setting your financial goals</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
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
    </div>
  )
}
