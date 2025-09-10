"use client"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { LogOut, AlertCircle } from "lucide-react"
import { useRouter } from "next/navigation"

interface LogoutPopupProps {
  isOpen: boolean
  onClose: () => void
}

export function LogoutPopup({ isOpen, onClose }: LogoutPopupProps) {
  const router = useRouter()

  const handleLoginRedirect = () => {
    onClose()
    router.push("/login")
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <DialogTitle className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            You have been logged out
          </DialogTitle>
          <DialogDescription className="text-gray-600 dark:text-gray-400 text-base">
            Please login to continue using MoneyPal and access your profile information.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col space-y-3 mt-6">
          <Button
            onClick={handleLoginRedirect}
            className="w-full bg-money-green-600 hover:bg-money-green-700 text-white font-medium py-3"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Click here to login
          </Button>
          <Button variant="outline" onClick={onClose} className="w-full bg-transparent">
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
