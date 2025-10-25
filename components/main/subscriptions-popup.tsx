"use client"

import { useState } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { PlusCircle, CreditCard } from "lucide-react"
import { SwipeableSubscriptionItem } from "./swipeable-subscription-item"
import { EditSubscriptionDialog } from "./edit-subscription-dialog"
import { AddSubscriptionDialog } from "./add-subscription-dialog"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"

interface Subscription {
  id: string
  merchant: string
  amount: number
  next_date: string
  last_use_date: string
  bank_name: string
  account_last4: string
  cadence: string
  currency: string
}

interface SubscriptionsPopupProps {
  isOpen: boolean
  onClose: () => void
  subscriptions: Subscription[]
  userId: string | null
  onRefresh: () => void
  loading: boolean
}

export function SubscriptionsPopup({
  isOpen,
  onClose,
  subscriptions,
  userId,
  onRefresh,
  loading,
}: SubscriptionsPopupProps) {
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null)
  const [deletingSubscriptionId, setDeletingSubscriptionId] = useState<string | null>(null)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const supabase = createClient()

  const handleEdit = (subscription: Subscription) => {
    setEditingSubscription(subscription)
  }

  const handleDelete = (id: string) => {
    setDeletingSubscriptionId(id)
  }

  const confirmDelete = async () => {
    if (!deletingSubscriptionId) return

    try {
      const { error } = await supabase.from("subscriptions").delete().eq("id", deletingSubscriptionId)

      if (error) throw error

      toast.success("Subscription deleted successfully")
      onRefresh()
    } catch (error) {
      console.error("Error deleting subscription:", error)
      toast.error("Failed to delete subscription")
    } finally {
      setDeletingSubscriptionId(null)
    }
  }

  const handleSaveEdit = async (updatedSubscription: Subscription) => {
    try {
      const { error } = await supabase
        .from("subscriptions")
        .update({
          merchant: updatedSubscription.merchant,
          amount: updatedSubscription.amount,
          cadence: updatedSubscription.cadence,
          last_use_date: updatedSubscription.last_use_date,
          next_date: updatedSubscription.next_date,
        })
        .eq("id", updatedSubscription.id)

      if (error) throw error

      toast.success("Subscription updated successfully")
      onRefresh()
    } catch (error) {
      console.error("Error updating subscription:", error)
      toast.error("Failed to update subscription")
    }
  }

  const handleAddSubscription = async (newSubscription: any) => {
    try {
      const { error } = await supabase.from("subscriptions").insert([newSubscription])

      if (error) throw error

      toast.success("Subscription added successfully")
      onRefresh()
    } catch (error) {
      console.error("Error adding subscription:", error)
      toast.error("Failed to add subscription")
    }
  }

  return (
    <>
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="bottom" className="h-[85vh] flex flex-col p-3 sm:p-6">
          <SheetHeader className="pb-2">
            <SheetTitle className="text-lg">Your Subscriptions</SheetTitle>
            <SheetDescription className="text-sm swipe-text-sweep">Swipe left to edit or delete</SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 -mx-1">
            <div className="space-y-2 px-1">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : subscriptions.length > 0 ? (
                subscriptions.map((subscription) => (
                  <SwipeableSubscriptionItem
                    key={subscription.id}
                    subscription={subscription}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))
              ) : (
                <div className="text-center py-8">
                  <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No subscriptions found</p>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="pt-3 border-t border-gray-800">
            <Button className="w-full bg-[#2d4900] hover:bg-[#2d4900]/90" onClick={() => setIsAddDialogOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" /> Add Subscription
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Edit Dialog */}
      <EditSubscriptionDialog
        isOpen={!!editingSubscription}
        onClose={() => setEditingSubscription(null)}
        subscription={editingSubscription}
        onSave={handleSaveEdit}
      />

      {/* Add Dialog */}
      <AddSubscriptionDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onSave={handleAddSubscription}
        userId={userId}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingSubscriptionId} onOpenChange={() => setDeletingSubscriptionId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Subscription?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure this subscription is inactive and you wish to delete it? This action cannot be undone and
              will permanently remove this subscription from your records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
