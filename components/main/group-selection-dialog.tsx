"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Users, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { Expense } from "@/app/(main)/insights/page"
import { SplitExpenseDialog } from "./split-expense-dialog"

interface Group {
  id: string
  name: string
  description: string | null
}

interface GroupSelectionDialogProps {
  isOpen: boolean
  onClose: () => void
  transaction: Expense | null
}

export function GroupSelectionDialog({ isOpen, onClose, transaction }: GroupSelectionDialogProps) {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      if (!isOpen) return
      setLoading(true)
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) return
        // groups where current user is a member
        const { data, error } = await supabase
          .from("split_group_members")
          .select("group_id, split_groups!inner(id,name,description)")
          .eq("user_id", user.id)
        if (error) throw error
        const uniq: Record<string, Group> = {}
        ;(data || []).forEach((row: any) => {
          if (row.split_groups) {
            uniq[row.split_groups.id] = {
              id: row.split_groups.id,
              name: row.split_groups.name,
              description: row.split_groups.description ?? null,
            }
          }
        })
        setGroups(Object.values(uniq))
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md mx-auto bg-background border border-gray-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Select Group
            </DialogTitle>
          </DialogHeader>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : (
            <ScrollArea className="max-h-[50vh] pr-2">
              <div className="space-y-2">
                {groups.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No groups found. Create one from the Split tab.</p>
                ) : (
                  groups.map((g) => (
                    <Button
                      key={g.id}
                      variant="outline"
                      className="w-full justify-start bg-transparent"
                      onClick={() => setSelectedGroup(g)}
                    >
                      <span className="font-medium">{g.name}</span>
                      {g.description ? (
                        <span className="ml-2 text-xs text-muted-foreground">• {g.description}</span>
                      ) : null}
                    </Button>
                  ))
                )}
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>

      {selectedGroup && transaction && (
        <SplitExpenseDialog
          isOpen={!!selectedGroup}
          onClose={() => setSelectedGroup(null)}
          group={selectedGroup}
          transaction={transaction}
        />
      )}
    </>
  )
}
