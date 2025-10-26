"use client"

import { useState, useEffect } from "react"

interface ChartData {
  name: string
  value: number
  color: string
  percentage: number
}

interface DoughnutChartProps {
  data: ChartData[]
  onSegmentClick?: (name: string, value: number, percentage: number) => void
  showLegend?: boolean
}

export function DoughnutChart({ data, onSegmentClick, showLegend = true }: DoughnutChartProps) {
  const [hoveredSegment, setHoveredSegment] = useState<number | null>(null)
  const [clickedSegment, setClickedSegment] = useState<number | null>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (!target.closest("svg") && !target.closest(".legend-item")) {
        setClickedSegment(null)
      }
    }

    document.addEventListener("click", handleClickOutside)
    return () => {
      document.removeEventListener("click", handleClickOutside)
    }
  }, [])

  if (!data || !Array.isArray(data) || data.length === 0) {
    return (
      <div className="w-full h-80 flex items-center justify-center">
        <p className="text-muted-foreground">No data available for chart</p>
      </div>
    )
  }

  const totalSpent = data.reduce((sum, item) => sum + item.value, 0)
  const radius = 120
  const innerRadius = 70
  const centerX = 150
  const centerY = 150

  // Calculate angles for each segment
  let currentAngle = -90 // Start from top
  const segments = data.map((item, index) => {
    const angle = (item.value / totalSpent) * 360
    const startAngle = currentAngle
    const endAngle = currentAngle + angle
    const midAngle = currentAngle + angle / 2
    currentAngle = endAngle

    // Calculate path for donut segment
    const startAngleRad = (startAngle * Math.PI) / 180
    const endAngleRad = (endAngle * Math.PI) / 180

    const x1 = centerX + radius * Math.cos(startAngleRad)
    const y1 = centerY + radius * Math.sin(startAngleRad)
    const x2 = centerX + radius * Math.cos(endAngleRad)
    const y2 = centerY + radius * Math.sin(endAngleRad)

    const x3 = centerX + innerRadius * Math.cos(endAngleRad)
    const y3 = centerY + innerRadius * Math.sin(endAngleRad)
    const x4 = centerX + innerRadius * Math.cos(startAngleRad)
    const y4 = centerY + innerRadius * Math.sin(startAngleRad)

    const largeArcFlag = angle > 180 ? 1 : 0

    const pathData = [
      `M ${x1} ${y1}`,
      `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
      `L ${x3} ${y3}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x4} ${y4}`,
      "Z",
    ].join(" ")

    // Determine if segment is on left or right side based on mid angle
    const normalizedMidAngle = ((midAngle % 360) + 360) % 360
    const isLeftSide = normalizedMidAngle > 90 && normalizedMidAngle < 270

    return {
      ...item,
      pathData,
      index,
      midAngle,
      isLeftSide,
    }
  })

  const activeSegment = clickedSegment !== null ? clickedSegment : hoveredSegment

  return (
    <div className="w-full">
      <div className="relative flex items-center justify-center">
        <svg width="300" height="300" className="drop-shadow-sm">
          {segments.map((segment) => (
            <path
              key={segment.index}
              d={segment.pathData}
              fill={segment.color}
              className={`cursor-pointer transition-all duration-200 ${
                hoveredSegment === segment.index ? "opacity-80 drop-shadow-lg" : "opacity-100"
              }`}
              onMouseEnter={() => setHoveredSegment(segment.index)}
              onMouseLeave={() => setHoveredSegment(null)}
              onClick={() => {
                setClickedSegment(clickedSegment === segment.index ? null : segment.index)
                if (onSegmentClick) {
                  onSegmentClick(segment.name, segment.value, segment.percentage)
                }
              }}
            />
          ))}
        </svg>

        {/* Center text showing total */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <p className="text-2xl font-bold text-foreground">₹{Math.round(totalSpent).toLocaleString("en-IN")}</p>
            <p className="text-sm text-muted-foreground">Total Debit</p>
          </div>
        </div>

        {/* Tooltip */}
        {activeSegment !== null && (
          <div
            className={`absolute top-1/2 transform -translate-y-1/2 bg-background border-2 border-border rounded-lg p-4 shadow-xl backdrop-blur-sm z-10 ${
              segments[activeSegment].isLeftSide ? "left-8" : "right-8"
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: segments[activeSegment].color }} />
                <p className="font-bold text-foreground">{segments[activeSegment].name}</p>
              </div>
              <div className="space-y-1 text-sm">
                <p className="text-muted-foreground">
                  <span className="font-semibold text-foreground">Amount:</span> ₹
                  {segments[activeSegment].value.toLocaleString("en-IN")}
                </p>
                <p className="text-muted-foreground">
                  <span className="font-semibold text-foreground">Percentage:</span>{" "}
                  {segments[activeSegment].percentage}%
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      {showLegend && (
        <div className="flex flex-wrap justify-center gap-3 mt-6">
          {data.map((item, index) => (
            <div
              key={index}
              className={`legend-item flex items-center gap-2 px-3 py-1 bg-muted/30 rounded-full cursor-pointer transition-all ${
                activeSegment === index ? "bg-muted/50 scale-105" : ""
              }`}
              onMouseEnter={() => setHoveredSegment(index)}
              onMouseLeave={() => setHoveredSegment(null)}
              onClick={() => {
                setClickedSegment(clickedSegment === index ? null : index)
                if (onSegmentClick) {
                  onSegmentClick(item.name, item.value, item.percentage)
                }
              }}
            >
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-xs font-medium text-foreground">{item.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
