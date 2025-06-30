"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ChevronDown, Calendar, ChevronLeft, ChevronRight } from "lucide-react"

interface MonthPickerProps {
  selectedMonth: string
  onMonthChange: (month: string) => void
}

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

const monthsShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export function MonthPicker({ selectedMonth, onMonthChange }: MonthPickerProps) {
  const [isOpen, setIsOpen] = useState(false)

  // Parse current selection
  const [year, month] = selectedMonth.split("-").map(Number)
  const currentDate = new Date()
  const currentYear = currentDate.getFullYear()
  const currentMonth = currentDate.getMonth() + 1 // getMonth() returns 0-11

  // State for picker navigation
  const [pickerYear, setPickerYear] = useState(year)

  // Generate available years (2025 to current year)
  const startYear = 2025
  const availableYears = Array.from({ length: currentYear - startYear + 1 }, (_, i) => startYear + i)

  // Check if a month is selectable
  const isMonthSelectable = (monthIndex: number, yearToCheck: number) => {
    if (yearToCheck < startYear) return false
    if (yearToCheck > currentYear) return false
    if (yearToCheck === currentYear && monthIndex + 1 > currentMonth) return false
    return true
  }

  // Format display text
  const getDisplayText = () => {
    return `${monthsShort[month - 1]} ${year}`
  }

  // Handle month selection
  const handleMonthSelect = (monthIndex: number) => {
    const newMonth = `${pickerYear}-${String(monthIndex + 1).padStart(2, "0")}`
    onMonthChange(newMonth)
    setIsOpen(false)
  }

  // Handle year navigation
  const canGoToPreviousYear = pickerYear > startYear
  const canGoToNextYear = pickerYear < currentYear

  const goToPreviousYear = () => {
    if (canGoToPreviousYear) {
      setPickerYear(pickerYear - 1)
    }
  }

  const goToNextYear = () => {
    if (canGoToNextYear) {
      setPickerYear(pickerYear + 1)
    }
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="w-full sm:w-auto justify-between min-w-[140px] bg-background hover:bg-muted/50 border-2"
        >
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#036704]" />
            <span className="font-medium">{getDisplayText()}</span>
          </div>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80 p-0">
        <div className="p-4">
          {/* Year Navigation Header */}
          <div className="flex items-center justify-between mb-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={goToPreviousYear}
              disabled={!canGoToPreviousYear}
              className="h-8 w-8"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold">{pickerYear}</h3>
            </div>

            <Button variant="ghost" size="icon" onClick={goToNextYear} disabled={!canGoToNextYear} className="h-8 w-8">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Month Grid */}
          <div className="grid grid-cols-3 gap-2">
            {months.map((monthName, index) => {
              const isSelectable = isMonthSelectable(index, pickerYear)
              const isSelected = pickerYear === year && index === month - 1

              return (
                <Button
                  key={monthName}
                  variant={isSelected ? "default" : "ghost"}
                  size="sm"
                  onClick={() => handleMonthSelect(index)}
                  disabled={!isSelectable}
                  className={`h-10 text-sm ${
                    isSelected
                      ? "bg-[#036704] hover:bg-[#025a03] text-white"
                      : isSelectable
                        ? "hover:bg-muted/50"
                        : "opacity-40 cursor-not-allowed"
                  }`}
                >
                  {monthsShort[index]}
                </Button>
              )
            })}
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2 mt-4 pt-4 border-t">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const currentMonth = `${currentYear}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`
                onMonthChange(currentMonth)
                setIsOpen(false)
              }}
              className="flex-1 text-xs"
            >
              Current Month
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const lastMonth =
                  currentDate.getMonth() === 0
                    ? `${currentYear - 1}-12`
                    : `${currentYear}-${String(currentDate.getMonth()).padStart(2, "0")}`
                onMonthChange(lastMonth)
                setIsOpen(false)
              }}
              className="flex-1 text-xs"
            >
              Last Month
            </Button>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
