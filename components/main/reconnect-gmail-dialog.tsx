"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useGmailAuth } from "@/contexts/gmail-auth-context"
import { MailWarning } from "lucide-react"

export function ReconnectGmailDialog() {
  const { isTokenInvalid, reconnectGmail } = useGmailAuth()

  return (
    <AlertDialog open={isTokenInvalid}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex justify-center mb-4">
            <MailWarning className="h-12 w-12 text-red-500" />
          </div>
          <AlertDialogTitle className="text-center text-xl">Gmail Connection Expired</AlertDialogTitle>
          <AlertDialogDescription className="text-center">
            Your connection to Gmail has expired for security reasons. Please reconnect your account to continue
            receiving automatic financial insights.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogAction onClick={reconnectGmail} className="w-full bg-money-green-500 hover:bg-money-green-600">
          Connect Gmail
        </AlertDialogAction>
      </AlertDialogContent>
    </AlertDialog>
  )
}
