"use client"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { X, Calendar, Target, TrendingUp, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"

export interface Goal {
  id: string
  name: string
  description: string | null
  current_amount: number
  target_amount: number
  start_date: string
  due_date: string
  progress: number
  milestones: any
  last_celebrated_milestone: any
}

interface GoalDetailsDialogProps {
  goal: Goal | null
  isOpen: boolean
  onClose: () => void
}

export function GoalDetailsDialog({ goal, isOpen, onClose }: GoalDetailsDialogProps) {
  if (!goal) return null

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString("en-IN")}`
  }

  const remainingAmount = goal.target_amount - goal.current_amount
  const daysRemaining = Math.ceil((new Date(goal.due_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="text-xl font-bold">{goal.name}</DialogTitle>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-6 w-6">
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Progress Overview */}
          <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 p-6 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <span className="text-lg font-semibold">Progress</span>
              <Badge
                variant="secondary"
                className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 text-lg px-3 py-1"
              >
                {goal.progress.toFixed(1)}%
              </Badge>
            </div>
            <Progress value={goal.progress} className="h-3 mb-3" />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{formatCurrency(goal.current_amount)}</span>
              <span>{formatCurrency(goal.target_amount)}</span>
            </div>
          </div>

          {/* Goal Details */}
          <div className="space-y-4">
            {goal.description && (
              <div>
                <h4 className="font-medium text-sm text-muted-foreground mb-2">Description</h4>
                <p className="text-sm bg-muted/30 p-3 rounded-lg">{goal.description}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-muted/30 p-4 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <TrendingUp className="h-4 w-4 text-green-600" />
                  <span className="text-xs font-medium text-muted-foreground">CURRENT AMOUNT</span>
                </div>
                <p className="text-lg font-bold">{formatCurrency(goal.current_amount)}</p>
              </div>

              <div className="bg-muted/30 p-4 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <Target className="h-4 w-4 text-blue-600" />
                  <span className="text-xs font-medium text-muted-foreground">TARGET AMOUNT</span>
                </div>
                <p className="text-lg font-bold">{formatCurrency(goal.target_amount)}</p>
              </div>
            </div>

            <div className="bg-muted/30 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingUp className="h-4 w-4 text-orange-600" />
                <span className="text-xs font-medium text-muted-foreground">REMAINING AMOUNT</span>
              </div>
              <p className="text-lg font-bold text-orange-600">{formatCurrency(remainingAmount)}</p>
            </div>
          </div>

          {/* Timeline Information */}
          <div className="space-y-4 pt-4 border-t">
            <h4 className="font-medium text-sm text-muted-foreground">Timeline</h4>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                  <Calendar className="h-4 w-4 text-green-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Start Date</p>
                  <p className="text-sm font-medium">{formatDate(goal.start_date)}</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
                  <Target className="h-4 w-4 text-red-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Due Date</p>
                  <p className="text-sm font-medium">{formatDate(goal.due_date)}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3 bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Clock className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Days Remaining</p>
                <p className="text-sm font-medium">
                  {daysRemaining > 0 ? `${daysRemaining} days` : "Goal deadline passed"}
                </p>
              </div>
            </div>
          </div>

          {/* Milestones */}
          {goal.milestones && Object.keys(goal.milestones).length > 0 && (
            <div className="space-y-3 pt-4 border-t">
              <h4 className="font-medium text-sm text-muted-foreground">Milestones</h4>
              <div className="bg-muted/30 p-3 rounded-lg">
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap">
                  {JSON.stringify(goal.milestones, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {goal.last_celebrated_milestone && (
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground">Last Celebrated Milestone</h4>
              <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                <p className="text-sm">{JSON.stringify(goal.last_celebrated_milestone)}</p>
              </div>
            </div>
          )}

          {/* Close Button */}
          <div className="flex justify-center pt-4">
            <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700 px-8">
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
