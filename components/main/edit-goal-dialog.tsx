"use client"

import type React from "react"

import { useState, useEffect, useMemo } from "react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Calendar, Flag, Target, Milestone, X } from "lucide-react"

// Expanded Goal type to include all fields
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
      progress: progress, // Also save the calculated progress
    })
    setIsSaving(false)
    onClose()
  }

  if (!goal) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[90vw] max-w-sm max-h-[80vh] bg-gray-50 dark:bg-gray-900 border-0 p-0 m-4 rounded-2xl">
        <DialogHeader className="p-4 pb-0 flex-shrink-0 text-center">
          <DialogTitle className="text-lg">Edit Goal</DialogTitle>
        </DialogHeader>
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600"
        >
          <X className="h-5 w-5" />
          <span className="sr-only">Close</span>
        </button>

        <ScrollArea className="flex-1 px-4 max-h-[50vh]">
          <div className="grid gap-4 py-2">
            {/* Editable Fields */}
            <div className="grid gap-2">
              <Label htmlFor="name" className="text-sm">
                Goal Name
              </Label>
              <Input id="name" name="name" value={formData.name} onChange={handleInputChange} className="text-sm" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description" className="text-sm">
                Description
              </Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                className="text-sm min-h-[60px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="current_amount" className="text-sm">
                  Current (₹)
                </Label>
                <Input
                  id="current_amount"
                  name="current_amount"
                  type="number"
                  value={formData.current_amount}
                  onChange={handleInputChange}
                  className="text-sm"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="target_amount" className="text-sm">
                  Target (₹)
                </Label>
                <Input
                  id="target_amount"
                  name="target_amount"
                  type="number"
                  value={formData.target_amount}
                  onChange={handleInputChange}
                  className="text-sm"
                />
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <Label className="text-sm">Progress</Label>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <p className="text-xs text-right text-muted-foreground">{progress.toFixed(0)}%</p>
            </div>

            {/* Read-only Info */}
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
          </div>
        </ScrollArea>

        <DialogFooter className="p-4 pt-0 flex-shrink-0">
          <Button type="submit" onClick={handleSave} disabled={isSaving} className="w-full text-sm">
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
