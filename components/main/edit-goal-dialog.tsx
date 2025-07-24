"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { X } from "lucide-react"

interface Goal {
  id: string
  name: string
  description?: string | null
  current_amount: number
  target_amount: number
  start_date?: string | null
  due_date?: string | null
  milestones?: any
  last_celebrated_milestones?: any
}

interface EditGoalDialogProps {
  goal: Goal | null
  isOpen: boolean
  onClose: () => void
  onSave: (updatedGoal: Partial<Goal> & { id: string }) => void
}

export function EditGoalDialog({ goal, isOpen, onClose, onSave }: EditGoalDialogProps) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [targetAmount, setTargetAmount] = useState(0)
  const [currentAmount, setCurrentAmount] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (goal) {
      setName(goal.name)
      setDescription(goal.description || "")
      setTargetAmount(goal.target_amount)
      setCurrentAmount(goal.current_amount)
    }
  }, [goal])

  useEffect(() => {
    const newProgress = targetAmount > 0 ? (currentAmount / targetAmount) * 100 : 0
    setProgress(Math.min(newProgress, 100))
  }, [currentAmount, targetAmount])

  if (!goal) return null

  const handleSave = () => {
    onSave({
      id: goal.id,
      name,
      description,
      target_amount: targetAmount,
      current_amount: currentAmount,
    })
  }

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "Not set"
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-background p-0 max-h-[90vh] overflow-hidden">
        <DialogHeader className="p-6 pb-4 flex flex-row items-center justify-between">
          <div>
            <DialogTitle className="text-xl font-bold">Edit Goal</DialogTitle>
            <DialogDescription>Make changes to your goal. Click save when you're done.</DialogDescription>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-6 w-6">
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>
        <div className="grid gap-6 p-6 pt-0 max-h-[60vh] overflow-y-auto">
          <div className="space-y-2">
            <Label htmlFor="name">Goal Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="text-base" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="E.g., Down payment for a new car"
              className="text-base resize-none"
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="current-amount">Current Amount (₹)</Label>
              <Input
                id="current-amount"
                type="number"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(Number(e.target.value) || 0)}
                className="text-base"
                min="0"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="target-amount">Target Amount (₹)</Label>
              <Input
                id="target-amount"
                type="number"
                value={targetAmount}
                onChange={(e) => setTargetAmount(Number(e.target.value) || 0)}
                className="text-base"
                min="1"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Progress</Label>
            <div className="flex items-center gap-4">
              <Progress value={progress} className="w-full h-2" />
              <span className="text-sm font-medium text-muted-foreground min-w-[45px]">{progress.toFixed(0)}%</span>
            </div>
            <p className="text-xs text-muted-foreground">
              ₹{(targetAmount - currentAmount).toLocaleString("en-IN")} remaining to reach your goal
            </p>
          </div>

          <div className="border-t pt-4 mt-2 space-y-4 text-sm">
            <h4 className="font-medium text-foreground">Goal Details</h4>
            <div className="flex justify-between">
              <p className="font-medium text-muted-foreground">Start Date</p>
              <p className="text-right">{formatDate(goal.start_date)}</p>
            </div>
            <div className="flex justify-between">
              <p className="font-medium text-muted-foreground">Target Date</p>
              <p className="text-right">{formatDate(goal.due_date)}</p>
            </div>
            {goal.milestones && (
              <div className="flex justify-between">
                <p className="font-medium text-muted-foreground">Milestones</p>
                <p className="text-muted-foreground text-xs text-right max-w-[150px]">
                  {typeof goal.milestones === "string" ? goal.milestones : "Available in details"}
                </p>
              </div>
            )}
            {goal.last_celebrated_milestones && (
              <div className="flex justify-between">
                <p className="font-medium text-muted-foreground">Last Celebration</p>
                <p className="text-muted-foreground text-xs text-right max-w-[150px]">
                  {typeof goal.last_celebrated_milestones === "string"
                    ? goal.last_celebrated_milestones
                    : "No celebrations yet"}
                </p>
              </div>
            )}
          </div>
        </div>
        <DialogFooter className="p-6 pt-4 border-t">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" onClick={handleSave} disabled={!name.trim() || targetAmount <= 0}>
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
