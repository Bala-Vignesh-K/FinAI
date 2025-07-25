"use client"

import type React from "react"

import { useState, useEffect, useMemo } from "react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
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
      <DialogContent className="w-[95vw] max-w-md max-h-[85vh] bg-gray-50 dark:bg-gray-900 border-0 p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-xl">Edit Goal</DialogTitle>
        </DialogHeader>
        <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogClose>

        <ScrollArea className="flex-1 px-6">
          <div className="grid gap-6 py-4">
            {/* Editable Fields */}
            <div className="grid gap-2">
              <Label htmlFor="name">Goal Name</Label>
              <Input id="name" name="name" value={formData.name} onChange={handleInputChange} className="col-span-3" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                className="col-span-3 min-h-[80px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="current_amount">Current Amount (₹)</Label>
                <Input
                  id="current_amount"
                  name="current_amount"
                  type="number"
                  value={formData.current_amount}
                  onChange={handleInputChange}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="target_amount">Target Amount (₹)</Label>
                <Input
                  id="target_amount"
                  name="target_amount"
                  type="number"
                  value={formData.target_amount}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <Label>Progress</Label>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                <div
                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <p className="text-sm text-right text-muted-foreground">{progress.toFixed(0)}%</p>
            </div>

            {/* Read-only Info */}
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
          </div>
        </ScrollArea>

        <DialogFooter className="p-6 pt-0">
          <Button type="submit" onClick={handleSave} disabled={isSaving} className="w-full">
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
