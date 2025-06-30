"use client"

import type React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { TrendingUp, TrendingDown, Lightbulb, Target, AlertTriangle } from "lucide-react"

interface OverspendCardProps {
  category: string
  percentage: number
  amount: number
  icon: React.ReactNode
  tips: string[]
}

export function OverspendCard({ category, percentage, amount, icon, tips }: OverspendCardProps) {
  const isOverspend = percentage > 0
  const TrendIcon = isOverspend ? TrendingUp : TrendingDown

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Card className="card-enhanced cursor-pointer hover:scale-[1.02] transition-all duration-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-muted/30 rounded-lg">{icon}</div>
                <div>
                  <h3 className="font-semibold text-sm">{category}</h3>
                  <div className="flex items-center gap-1 mt-1">
                    <TrendIcon className={`h-3 w-3 ${isOverspend ? "text-red-500" : "text-green-500"}`} />
                    <span className={`text-xs font-medium ${isOverspend ? "text-red-500" : "text-green-500"}`}>
                      {isOverspend ? "+" : ""}
                      {percentage}% vs usual
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold">₹{amount.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">this month</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </SheetTrigger>

      <SheetContent side="bottom" className="h-[60vh]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-[#036704]" />
            Tips for {category}
          </SheetTitle>
          <SheetDescription>
            You've {isOverspend ? "overspent" : "saved"} {Math.abs(percentage)}% compared to your usual spending in this
            category.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {tips.map((tip, index) => (
            <div key={index} className="flex items-start gap-3 p-3 bg-muted/20 rounded-lg">
              <Target className="h-4 w-4 text-[#036704] mt-0.5 flex-shrink-0" />
              <p className="text-sm">{tip}</p>
            </div>
          ))}

          <div className="mt-6 p-4 bg-[#036704]/10 rounded-lg border border-[#036704]/20">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-[#036704]" />
              <span className="font-semibold text-sm">Quick Action</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Set a spending limit for {category} to get alerts before you overspend next month.
            </p>
            <Button size="sm" className="mt-3 bg-[#036704] hover:bg-[#025a03]">
              Set Limit
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
