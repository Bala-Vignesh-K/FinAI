"use client"

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"

interface ChartData {
  name: string
  value: number
  color: string
  percentage: number
}

interface DoughnutChartProps {
  data: ChartData[]
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload
    return (
      <div className="bg-background border-2 border-border rounded-lg p-4 shadow-xl backdrop-blur-sm">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: data.color }} />
            <p className="font-bold text-foreground">{data.name}</p>
          </div>
          <div className="space-y-1 text-sm">
            <p className="text-muted-foreground">
              <span className="font-semibold text-foreground">Amount:</span> ₹{data.value.toLocaleString("en-IN")}
            </p>
            <p className="text-muted-foreground">
              <span className="font-semibold text-foreground">Percentage:</span> {data.percentage}%
            </p>
          </div>
        </div>
      </div>
    )
  }
  return null
}

const CustomLegend = ({ payload }: any) => {
  if (!payload || !Array.isArray(payload)) {
    return null
  }

  return (
    <div className="flex flex-wrap justify-center gap-3 mt-6">
      {payload.slice(0, 6).map((entry: any, index: number) => (
        <div key={index} className="flex items-center gap-2 px-3 py-1 bg-muted/30 rounded-full">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-xs font-medium text-foreground">{entry.value}</span>
        </div>
      ))}
      {payload.length > 6 && (
        <div className="flex items-center gap-2 px-3 py-1 bg-muted/30 rounded-full">
          <span className="text-xs font-medium text-muted-foreground">+{payload.length - 6} more</span>
        </div>
      )}
    </div>
  )
}

export function DoughnutChart({ data }: DoughnutChartProps) {
  console.log("DoughnutChart received data:", data)
  console.log("Chart data received by DoughnutChart:", {
    isArray: Array.isArray(data),
    length: data?.length,
    items: data,
    hasValidItems: data?.every((item) => item.value > 0),
    totalValue: data?.reduce((sum, item) => sum + item.value, 0),
  })

  if (!data || !Array.isArray(data) || data.length === 0) {
    console.log("DoughnutChart: No valid data provided")
    return (
      <div className="w-full h-80 flex items-center justify-center">
        <p className="text-muted-foreground">No data available for chart</p>
      </div>
    )
  }

  // Calculate total for display
  const totalSpent = data.reduce((sum, item) => sum + item.value, 0)

  return (
    <div className="w-full">
      {/* Total spent display in center */}
      <div className="relative">
        <div className="w-full h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={120}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    className="hover:opacity-80 transition-opacity cursor-pointer"
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "transparent" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Center text showing total */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <p className="text-2xl font-bold text-foreground">₹{totalSpent.toLocaleString("en-IN")}</p>
            <p className="text-sm text-muted-foreground">Total Spent</p>
          </div>
        </div>
      </div>

      {/* Legend */}
      <CustomLegend payload={data.map((item) => ({ value: item.name, color: item.color }))} />
    </div>
  )
}
