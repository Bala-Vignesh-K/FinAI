"use client"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Calendar, Flag, Target, Milestone, X } from "lucide-react"

// Goal type to match the existing structure
export interface Goal {
  id: string
  name: string
  description: string | null
  current_amount: number
  target_amount: number
  start_date: string
  due_date: string
  milestones: any
  last_celebrated_milestone: any
  progress: number
}

interface ViewGoalDialogProps {
  goal: Goal | null
  isOpen: boolean
  onClose: () => void
}

export function ViewGoalDialog({ goal, isOpen, onClose }: ViewGoalDialogProps) {
  if (!goal) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] bg-gray-50 dark:bg-gray-900 border-0">
        <DialogHeader>
          <DialogTitle className="text-xl">Goal Details</DialogTitle>
        </DialogHeader>
        <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogClose>

        <div className="grid gap-6 py-4">
          {/* Goal Information */}
          <div className="grid gap-2">
            <Label>Goal Name</Label>
            <div className="p-3 bg-muted/50 rounded-md">
              <p className="font-medium">{goal.name}</p>
            </div>
          </div>

          {goal.description && (
            <div className="grid gap-2">
              <Label>Description</Label>
              <div className="p-3 bg-muted/50 rounded-md">
                <p className="text-sm">{goal.description}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Current Amount</Label>
              <div className="p-3 bg-muted/50 rounded-md">
                <p className="font-medium">₹{goal.current_amount.toLocaleString("en-IN")}</p>
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Target Amount</Label>
              <div className="p-3 bg-muted/50 rounded-md">
                <p className="font-medium">₹{goal.target_amount.toLocaleString("en-IN")}</p>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <Label>Progress</Label>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
              <div
                className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${goal.progress}%` }}
              ></div>
            </div>
            <p className="text-sm text-right text-muted-foreground">{goal.progress.toFixed(0)}%</p>
          </div>

          {/* Additional Info */}
          <div className="border-t pt-4 mt-2 grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="font-medium">Start Date</p>
                <p className="text-muted-foreground">{new Date(goal.start_date).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="font-medium">Due Date</p>
                <p className="text-muted-foreground">{new Date(goal.due_date).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="font-medium">Milestones</p>
                <p className="text-muted-foreground">
                  {goal.milestones ? Object.keys(goal.milestones).length : "None"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Milestone className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="font-medium">Last Celebrated</p>
                <p className="text-muted-foreground">{goal.last_celebrated_milestone || "None"}</p>
              </div>
            </div>
          </div>

          {/* Remaining Amount */}
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">Remaining to Goal</p>
                <p className="text-lg font-bold text-blue-600 dark:text-blue-400">
                  ₹{(goal.target_amount - goal.current_amount).toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
