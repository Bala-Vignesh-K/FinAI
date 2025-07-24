"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
  progress: number
}

interface EditGoalDialogProps {
  goal: Goal | null
  isOpen: boolean
  onClose: () => void
  onSave: (updatedGoal: Partial<Goal> & { id: string }) => void
}

export function EditGoalDialog({ goal, isOpen, onClose, onSave }: EditGoalDialogProps) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    target_amount: 0,
    current_amount: 0,
  })

  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (goal) {
      setFormData({
        name: goal.name || "",
        description: goal.description || "",
        target_amount: goal.target_amount || 0,
        current_amount: goal.current_amount || 0,
      })
      setProgress(goal.progress || 0)
    }
  }, [goal])

  useEffect(() => {
    if (formData.target_amount > 0) {
      const newProgress = (formData.current_amount / formData.target_amount) * 100
      setProgress(Math.min(newProgress, 100))
    } else {
      setProgress(0)
    }
  }, [formData.current_amount, formData.target_amount])

  const handleInputChange = (field: string, value: string | number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleSave = () => {
    if (!goal) return

    onSave({
      id: goal.id,
      name: formData.name,
      description: formData.description,
      target_amount: formData.target_amount,
      current_amount: formData.current_amount,
    })
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Not set"
    return new Date(dateString).toLocaleDateString("en-IN")
  }

  if (!goal) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="text-xl font-semibold">Edit Goal</DialogTitle>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Editable Fields */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="name" className="text-sm font-medium">
                Goal Name
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                className="mt-1"
                placeholder="Enter goal name"
              />
            </div>

            <div>
              <Label htmlFor="description" className="text-sm font-medium">
                Description
              </Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange("description", e.target.value)}
                className="mt-1"
                placeholder="Enter goal description"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="target_amount" className="text-sm font-medium">
                  Target Amount (₹)
                </Label>
                <Input
                  id="target_amount"
                  type="number"
                  value={formData.target_amount}
                  onChange={(e) => handleInputChange("target_amount", Number.parseFloat(e.target.value) || 0)}
                  className="mt-1"
                  placeholder="0"
                />
              </div>

              <div>
                <Label htmlFor="current_amount" className="text-sm font-medium">
                  Current Amount (₹)
                </Label>
                <Input
                  id="current_amount"
                  type="number"
                  value={formData.current_amount}
                  onChange={(e) => handleInputChange("current_amount", Number.parseFloat(e.target.value) || 0)}
                  className="mt-1"
                  placeholder="0"
                />
              </div>
            </div>

            {/* Progress Display */}
            <div>
              <Label className="text-sm font-medium">Progress</Label>
              <div className="mt-2">
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-1">
                  <span>₹{formData.current_amount.toLocaleString("en-IN")}</span>
                  <span>{progress.toFixed(1)}%</span>
                  <span>₹{formData.target_amount.toLocaleString("en-IN")}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Read-only Information */}
          <div className="border-t pt-4">
            <h4 className="text-sm font-medium text-muted-foreground mb-3">Goal Information</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <Label className="text-xs text-muted-foreground">Start Date</Label>
                <p className="mt-1">{formatDate(goal.start_date)}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Due Date</Label>
                <p className="mt-1">{formatDate(goal.due_date)}</p>
              </div>
            </div>

            {goal.milestones && (
              <div className="mt-4">
                <Label className="text-xs text-muted-foreground">Milestones</Label>
                <p className="mt-1 text-sm">
                  {typeof goal.milestones === "object"
                    ? JSON.stringify(goal.milestones, null, 2)
                    : goal.milestones || "No milestones set"}
                </p>
              </div>
            )}

            {goal.last_celebrated_milestones && (
              <div className="mt-4">
                <Label className="text-xs text-muted-foreground">Last Celebrated Milestones</Label>
                <p className="mt-1 text-sm">
                  {typeof goal.last_celebrated_milestones === "object"
                    ? JSON.stringify(goal.last_celebrated_milestones, null, 2)
                    : goal.last_celebrated_milestones || "None"}
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700">
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
