"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Bell, User, CreditCard, PiggyBank, TrendingUp, Gift } from "lucide-react"
import { NotificationPopup } from "@/components/main/notification-popup"
import { createClient } from "@/lib/supabase/client"
import { SwipeableGoalCard } from "@/components/main/swipeable-goal-card"

type Goal = {
  id: string
  name: string
  target_amount: number
  current_amount: number
  description: string | null
  created_at: string
  user_id: string
  category: string | null
  deadline: string | null
  icon: string | null
}

export default function DashboardPage() {
  const router = useRouter()
  const [showNotifications, setShowNotifications] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [userName, setUserName] = useState("")
  const [goals, setGoals] = useState<Goal[]>([])

  useEffect(() => {
    const supabase = createClient()

    const fetchUserData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("full_name")
          .eq("user_id", user.id)
          .single()
        if (profile) {
          setUserName(profile.full_name || "User")
        }
      }
    }

    const fetchUnreadNotifications = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const { count } = await supabase
          .from("nudges")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("is_read", false)
        setUnreadCount(count || 0)
      }
    }

    const fetchGoals = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const { data, error } = await supabase
          .from("goals")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(3)
        if (data) {
          setGoals(data)
        }
      }
    }

    fetchUserData()
    fetchUnreadNotifications()
    fetchGoals()
  }, [])

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return `Good morning, ${userName.split(" ")[0]}!`
    if (hour < 17) return `Good afternoon, ${userName.split(" ")[0]}!`
    return `Good evening, ${userName.split(" ")[0]}!`
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-4 pb-24">
      {/* Header */}
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="w-12 h-12 rounded-full bg-muted"
            onClick={() => router.push("/profile")}
          >
            <User className="w-6 h-6 text-muted-foreground" />
          </Button>
          <div>
            <h1 className="text-xl font-bold">FinAI</h1>
            <p className="text-muted-foreground text-sm">{getGreeting()}</p>
          </div>
        </div>
        <div className="relative">
          <Button variant="ghost" size="icon" onClick={() => setShowNotifications(true)} className="relative">
            <Bell className="w-6 h-6" />
            {unreadCount > 0 && (
              <Badge className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center p-0 bg-green-500 text-white text-xs">
                {unreadCount}
              </Badge>
            )}
          </Button>
        </div>
      </header>

      {/* Monthly Insights Banner */}
      <Card className="bg-green-600/10 border-green-600/20 mb-6">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-green-600/20 p-2 rounded-lg">
              <Gift className="w-6 h-6 text-green-700 dark:text-green-300" />
            </div>
            <div>
              <p className="font-semibold text-green-800 dark:text-green-300">Monthly insights ready!</p>
              <p className="text-sm text-green-700 dark:text-green-400">View your spending analysis</p>
            </div>
          </div>
          <Link href="/insights">
            <Button className="bg-green-600 hover:bg-green-700 text-white rounded-lg">View</Button>
          </Link>
        </CardContent>
      </Card>

      {/* Money Matters Section */}
      <section className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-bold">Money Matters</h2>
          <Link href="/insights?openTransactions=true" className="text-sm font-medium text-primary hover:underline">
            view all
          </Link>
        </div>
        <div className="space-y-3">
          <Card className="bg-blue-500 text-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-3 rounded-lg">
                  <PiggyBank className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm">Savings Account</p>
                  <p className="text-2xl font-bold">₹1,50,000</p>
                </div>
              </div>
              <Button variant="ghost" className="bg-white/20 hover:bg-white/30 text-white rounded-lg">
                View
              </Button>
            </CardContent>
          </Card>
          <Card className="bg-orange-500 text-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-3 rounded-lg">
                  <CreditCard className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm">Credit Card</p>
                  <p className="text-2xl font-bold">-₹25,000</p>
                </div>
              </div>
              <Button variant="ghost" className="bg-white/20 hover:bg-white/30 text-white rounded-lg">
                View
              </Button>
            </CardContent>
          </Card>
          <Card className="bg-green-500 text-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-3 rounded-lg">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm">Investment Portfolio</p>
                  <p className="text-2xl font-bold">Coming Soon!</p>
                </div>
              </div>
              <Button variant="ghost" className="bg-white/20 hover:bg-white/30 text-white rounded-lg">
                View
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Your Goals Section */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-bold">Your Goals</h2>
          <Link href="/goals" className="text-sm font-medium text-primary hover:underline">
            view all
          </Link>
        </div>
        <div className="space-y-3">
          {goals.length > 0 ? (
            goals.map((goal) => <SwipeableGoalCard key={goal.id} goal={goal} />)
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-6 text-center">
                <p className="mb-2 text-muted-foreground">You haven't set any goals yet.</p>
                <Link href="/goals">
                  <Button>Create a Goal</Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      <NotificationPopup
        isOpen={showNotifications}
        onClose={() => setShowNotifications(false)}
        onUnreadCountChange={setUnreadCount}
      />
    </div>
  )
}
