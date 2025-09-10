"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { Loader2, Phone } from "lucide-react"

interface MobileNumberPopupProps {
  isOpen: boolean
  onClose: () => void
  onSaved: () => void
  userId: string
}

export function MobileNumberPopup({ isOpen, onClose, onSaved, userId }: MobileNumberPopupProps) {
  const [mobileNumber, setMobileNumber] = useState("")
  const [saving, setSaving] = useState(false)
  const supabase = createClient()

  const handleSave = async () => {
    if (!mobileNumber.trim()) {
      toast.error("Please enter a mobile number")
      return
    }

    // Basic mobile number validation (10 digits)
    const cleanNumber = mobileNumber.replace(/\D/g, "")
    if (cleanNumber.length !== 10) {
      toast.error("Please enter a valid 10-digit mobile number")
      return
    }

    try {
      setSaving(true)

      const { error } = await supabase
        .from("user_profiles")
        .update({ mobile_number: cleanNumber })
        .eq("user_id", userId)

      if (error) {
        console.error("Error updating mobile number:", error)
        toast.error("Failed to save mobile number")
        return
      }

      toast.success("Mobile number saved successfully")
      onSaved()
      onClose()
      setMobileNumber("")
    } catch (error) {
      console.error("Error saving mobile number:", error)
      toast.error("Failed to save mobile number")
    } finally {
      setSaving(false)
    }
  }

  const handleClose = () => {
    if (!saving) {
      onClose()
      setMobileNumber("")
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5 text-money-green-500" />
            Mobile Number Required
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Mobile number is needed to use this functionality. Please enter your mobile number to continue.
          </p>
          <div className="space-y-2">
            <Label htmlFor="mobile">Mobile Number</Label>
            <Input
              id="mobile"
              type="tel"
              placeholder="Enter 10-digit mobile number"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              maxLength={10}
              disabled={saving}
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={handleClose} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-money-green-500 hover:bg-money-green-600">
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
