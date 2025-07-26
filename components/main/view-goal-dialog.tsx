"use client"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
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
      <DialogContent className="w-[90vw] max-w-sm max-h-[80vh] bg-gray-50 dark:bg-gray-900 border-0 p-0 m-4 rounded-2xl">
        <DialogHeader className="p-4 pb-0 flex-shrink-0 text-center">
          <DialogTitle className="text-lg">Goal Details</DialogTitle>
        </DialogHeader>
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600"
        >
          <X className="h-5 w-5" />
          <span className="sr-only">Close</span>
        </button>

        <ScrollArea className="flex-1 px-4 max-h-[55vh]">
          <div className="grid gap-4 py-2">
            {/* Goal Information */}
            <div className="grid gap-2">
              <Label className="text-sm">Goal Name</Label>
              <div className="p-3 bg-muted/50 rounded-md">
                <p className="font-medium text-sm">{goal.name}</p>
              </div>
            </div>

            {goal.description && (
              <div className="grid gap-2">
                <Label className="text-sm">Description</Label>
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-sm">{goal.description}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label className="text-sm">Current Amount</Label>
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="font-medium text-sm">₹{goal.current_amount.toLocaleString("en-IN")}</p>
                </div>
              </div>
              <div className="grid gap-2">
                <Label className="text-sm">Target Amount</Label>
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="font-medium text-sm">₹{goal.target_amount.toLocaleString("en-IN")}</p>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <Label className="text-sm">Progress</Label>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${goal.progress}%` }}
                ></div>
              </div>
              <p className="text-xs text-right text-muted-foreground">{goal.progress.toFixed(0)}%</p>
            </div>

            {/* Additional Info */}
            <div className="border-t pt-3 mt-2 grid grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Calendar className="h-3 w-3 text-muted-foreground" />
                <div>
                  <p className="font-medium">Start Date</p>
                  <p className="text-muted-foreground">{new Date(goal.start_date).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Flag className="h-3 w-3 text-muted-foreground" />
                <div>
                  <p className="font-medium">Due Date</p>
                  <p className="text-muted-foreground">{new Date(goal.due_date).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Target className="h-3 w-3 text-muted-foreground" />
                <div>
                  <p className="font-medium">Milestones</p>
                  <p className="text-muted-foreground">
                    {goal.milestones ? Object.keys(goal.milestones).length : "None"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Milestone className="h-3 w-3 text-muted-foreground" />
                <div>
                  <p className="font-medium">Last Celebrated</p>
                  <p className="text-muted-foreground">{goal.last_celebrated_milestone || "None"}</p>
                </div>
              </div>
            </div>

            {/* Remaining Amount */}
            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-blue-900 dark:text-blue-100">Remaining to Goal</p>
                  <p className="text-sm font-bold text-blue-600 dark:text-blue-400">
                    ₹{(goal.target_amount - goal.current_amount).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
