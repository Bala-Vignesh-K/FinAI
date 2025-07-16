"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface ChartData {
  name: string
  value: number
  color: string
  percentage: number
}

interface DoughnutChartProps {
  data: ChartData[]
  title?: string
}

export function DoughnutChart({ data, title = "Category Breakdown" }: DoughnutChartProps) {
  const [hoveredSegment, setHoveredSegment] = useState<number | null>(null)
  const [clickedSegment, setClickedSegment] = useState<number | null>(null)
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 })
  const chartRef = useRef<HTMLDivElement>(null)

  console.log("DoughnutChart - Received data:", data)
  console.log("DoughnutChart - Data length:", data.length)
  console.log(
    "DoughnutChart - Data items:",
    data.map((item) => ({ name: item.name, value: item.value })),
  )

  const total = data.reduce((sum, item) => sum + item.value, 0)
  console.log("DoughnutChart - Total calculated:", total)

  // Handle click outside to hide tooltip
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (chartRef.current && !chartRef.current.contains(target) && !target.closest(".legend-item")) {
        setClickedSegment(null)
      }
    }

    document.addEventListener("click", handleClickOutside)
    return () => document.removeEventListener("click", handleClickOutside)
  }, [])

  if (!data || data.length === 0) {
    return (
      <Card className="cred-card">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64">
            <p className="text-muted-foreground">No spending data for this month</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Calculate angles for each segment
  let currentAngle = -90 // Start from top
  const segments = data.map((item, index) => {
    const angle = (item.value / total) * 360
    const startAngle = currentAngle
    const endAngle = currentAngle + angle
    currentAngle += angle

    // Calculate path for donut segment
    const centerX = 150
    const centerY = 150
    const outerRadius = 80
    const innerRadius = 50

    const startAngleRad = (startAngle * Math.PI) / 180
    const endAngleRad = (endAngle * Math.PI) / 180

    const x1 = centerX + outerRadius * Math.cos(startAngleRad)
    const y1 = centerY + outerRadius * Math.sin(startAngleRad)
    const x2 = centerX + outerRadius * Math.cos(endAngleRad)
    const y2 = centerY + outerRadius * Math.sin(endAngleRad)

    const x3 = centerX + innerRadius * Math.cos(endAngleRad)
    const y3 = centerY + innerRadius * Math.sin(endAngleRad)
    const x4 = centerX + innerRadius * Math.cos(startAngleRad)
    const y4 = centerY + innerRadius * Math.sin(startAngleRad)

    const largeArcFlag = angle > 180 ? 1 : 0

    const pathData = [
      `M ${x1} ${y1}`,
      `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
      `L ${x3} ${y3}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x4} ${y4}`,
      "Z",
    ].join(" ")

    return {
      ...item,
      pathData,
      index,
      startAngle,
      endAngle,
      midAngle: startAngle + angle / 2,
    }
  })

  const handleMouseMove = (event: React.MouseEvent, index: number) => {
    if (clickedSegment === null) {
      setHoveredSegment(index)
      setTooltipPosition({ x: event.clientX, y: event.clientY })
    }
  }

  const handleMouseLeave = () => {
    if (clickedSegment === null) {
      setHoveredSegment(null)
    }
  }

  const handleClick = (index: number) => {
    if (clickedSegment === index) {
      setClickedSegment(null)
    } else {
      setClickedSegment(index)
      setHoveredSegment(null)
    }
  }

  const handleLegendClick = (index: number) => {
    handleClick(index)
  }

  const activeSegment = clickedSegment !== null ? clickedSegment : hoveredSegment
  const showTooltip = activeSegment !== null
  const tooltipData = showTooltip ? segments[activeSegment] : null

  return (
    <Card className="cred-card">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative" ref={chartRef}>
          {/* SVG Chart */}
          <div className="flex justify-center mb-6">
            <svg width="300" height="300" className="overflow-visible">
              {segments.map((segment, index) => (
                <path
                  key={index}
                  d={segment.pathData}
                  fill={segment.color}
                  stroke="white"
                  strokeWidth="2"
                  className={`cursor-pointer transition-all duration-200 ${
                    activeSegment === index ? "opacity-80 scale-105" : "hover:opacity-80"
                  }`}
                  onMouseMove={(e) => handleMouseMove(e, index)}
                  onMouseLeave={handleMouseLeave}
                  onClick={() => handleClick(index)}
                  style={{
                    transformOrigin: "150px 150px",
                    transform: activeSegment === index ? "scale(1.05)" : "scale(1)",
                  }}
                />
              ))}

              {/* Center text */}
              <text x="150" y="145" textAnchor="middle" className="text-sm font-medium fill-current">
                Total Spent
              </text>
              <text x="150" y="165" textAnchor="middle" className="text-lg font-bold fill-current">
                ₹{total.toLocaleString("en-IN")}
              </text>
            </svg>
          </div>

          {/* Legend */}
          <div className="grid grid-cols-2 gap-2">
            {data.map((item, index) => (
              <div
                key={index}
                className={`legend-item flex items-center space-x-2 p-2 rounded-lg cursor-pointer transition-all duration-200 ${
                  activeSegment === index ? "bg-muted/50" : "hover:bg-muted/30"
                }`}
                onClick={() => handleLegendClick(index)}
              >
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    ₹{item.value.toLocaleString("en-IN")} ({item.percentage}%)
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Tooltip */}
          {showTooltip && tooltipData && (
            <div
              className="fixed z-50 bg-black text-white px-3 py-2 rounded-lg shadow-lg pointer-events-none"
              style={{
                left: tooltipPosition.x + 10,
                top: tooltipPosition.y - 10,
                transform: "translate(-50%, -100%)",
              }}
            >
              <div className="text-sm font-medium">{tooltipData.name}</div>
              <div className="text-xs">
                ₹{tooltipData.value.toLocaleString("en-IN")} ({tooltipData.percentage}%)
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
