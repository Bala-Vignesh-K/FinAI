"use client"

import type React from "react"

import { useState, useEffect, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { X, Calendar, Target } from "lucide-react"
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

interface EditGoalDialogProps {
  goal: Goal | null
  isOpen: boolean
  onClose: () => void
  onSave: (updatedGoal: Partial<Goal> & { id: string }) => Promise<void>
}

export function EditGoalDialog({ goal, isOpen, onClose, onSave }: EditGoalDialogProps) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    target_amount: 0,
    current_amount: 0,
  })
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (goal) {
      setFormData({
        name: goal.name,
        description: goal.description || "",
        target_amount: goal.target_amount,
        current_amount: goal.current_amount,
      })
    }
  }, [goal])

  const progress = useMemo(() => {
    if (formData.target_amount > 0) {
      return (formData.current_amount / formData.target_amount) * 100
    }
    return 0
  }, [formData.current_amount, formData.target_amount])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    const isNumeric = name === "target_amount" || name === "current_amount"

    setFormData((prev) => ({
      ...prev,
      [name]: isNumeric ? Number(value) : value,
    }))
  }

  const handleSave = async () => {
    if (!goal) return
    setIsSaving(true)

    await onSave({
      id: goal.id,
      ...formData,
      progress: progress,
    })
    setIsSaving(false)
    onClose()
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  if (!goal) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="text-xl font-bold">Edit Goal</DialogTitle>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-6 w-6">
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Progress Overview */}
          <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">Current Progress</span>
              <Badge
                variant="secondary"
                className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
              >
                {progress.toFixed(1)}%
              </Badge>
            </div>
            <Progress value={progress} className="h-2 mb-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>₹{formData.current_amount.toLocaleString("en-IN")}</span>
              <span>₹{formData.target_amount.toLocaleString("en-IN")}</span>
            </div>
          </div>

          {/* Editable Fields */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="name" className="text-sm font-medium">
                Goal Name
              </Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Enter goal name"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="description" className="text-sm font-medium">
                Description
              </Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Describe your goal..."
                className="mt-1 min-h-[80px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="target_amount" className="text-sm font-medium">
                  Target Amount (₹)
                </Label>
                <Input
                  id="target_amount"
                  name="target_amount"
                  type="number"
                  value={formData.target_amount}
                  onChange={handleInputChange}
                  placeholder="0"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="current_amount" className="text-sm font-medium">
                  Current Amount (₹)
                </Label>
                <Input
                  id="current_amount"
                  name="current_amount"
                  type="number"
                  value={formData.current_amount}
                  onChange={handleInputChange}
                  placeholder="0"
                  className="mt-1"
                />
              </div>
            </div>
          </div>

          {/* Read-only Information */}
          <div className="space-y-4 pt-4 border-t">
            <h4 className="font-medium text-sm text-muted-foreground">Goal Information</h4>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Start Date</p>
                  <p className="text-sm font-medium">{formatDate(goal.start_date)}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Target className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Due Date</p>
                  <p className="text-sm font-medium">{formatDate(goal.due_date)}</p>
                </div>
              </div>
            </div>

            {goal.milestones && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Milestones</p>
                <p className="text-sm">{JSON.stringify(goal.milestones)}</p>
              </div>
            )}

            {goal.last_celebrated_milestone && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Last Celebrated Milestone</p>
                <p className="text-sm">{JSON.stringify(goal.last_celebrated_milestone)}</p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="outline" onClick={onClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving} className="bg-green-600 hover:bg-green-700">
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
