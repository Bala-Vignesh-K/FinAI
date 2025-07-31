"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Plus, Edit, Trash2 } from "lucide-react"
import { getGoalIcon } from "@/utils/goal-icon-mapper"
import { EditGoalDialog } from "@/components/main/edit-goal-dialog"
import { track } from "@vercel/analytics"

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  description: string
  targetDate: string
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)

  useEffect(() => {
    // Load goals from localStorage or API
    const savedGoals = localStorage.getItem("finai-goals")
    if (savedGoals) {
      setGoals(JSON.parse(savedGoals))
    } else {
      // Sample goals
      const sampleGoals: Goal[] = [
        {
          id: "1",
          name: "Emergency Fund",
          targetAmount: 10000,
          currentAmount: 3500,
          description: "Build an emergency fund for unexpected expenses",
          targetDate: "2024-12-31T00:00:00.000Z",
        },
        {
          id: "2",
          name: "New Car",
          targetAmount: 25000,
          currentAmount: 8000,
          description: "Save for a reliable new car",
          targetDate: "2025-06-30T00:00:00.000Z",
        },
      ]
      setGoals(sampleGoals)
      localStorage.setItem("finai-goals", JSON.stringify(sampleGoals))
    }

    track("Goals Page Viewed")
  }, [])

  const handleEditGoal = (goal: Goal) => {
    setEditingGoal(goal)
    setEditDialogOpen(true)
  }

  const handleUpdateGoal = (updatedGoal: Goal) => {
    const updatedGoals = goals.map((goal) => (goal.id === updatedGoal.id ? updatedGoal : goal))
    setGoals(updatedGoals)
    localStorage.setItem("finai-goals", JSON.stringify(updatedGoals))
  }

  const handleDeleteGoal = (goalId: string) => {
    const updatedGoals = goals.filter((goal) => goal.id !== goalId)
    setGoals(updatedGoals)
    localStorage.setItem("finai-goals", JSON.stringify(updatedGoals))
    track("Goal Deleted", { goalId })
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  return (
    <div className="container mx-auto p-4 pb-20">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Financial Goals</h1>
          <p className="text-muted-foreground">Track your progress towards your financial objectives</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Goal
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {goals.map((goal) => {
          const Icon = getGoalIcon(goal.name)
          const progress = (goal.currentAmount / goal.targetAmount) * 100
          const isOverdue = new Date(goal.targetDate) < new Date()

          return (
            <Card key={goal.id} className="relative">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{goal.name}</CardTitle>
                      <CardDescription className="text-sm">
                        Target: {formatDate(goal.targetDate)}
                        {isOverdue && <span className="text-red-500 ml-1">(Overdue)</span>}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex space-x-1">
                    <Button variant="ghost" size="sm" onClick={() => handleEditGoal(goal)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteGoal(goal.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span>Progress</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Current</span>
                    <span className="font-medium">{formatCurrency(goal.currentAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Target</span>
                    <span className="font-medium">{formatCurrency(goal.targetAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Remaining</span>
                    <span className="font-medium">{formatCurrency(goal.targetAmount - goal.currentAmount)}</span>
                  </div>
                  {goal.description && <p className="text-sm text-muted-foreground mt-2">{goal.description}</p>}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <EditGoalDialog
        goal={editingGoal}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onUpdateGoal={handleUpdateGoal}
      />
    </div>
  )
}
