interface RingChartPlaceholderProps {
  category: string
  percentage: number
  colorClass: string
}

export function RingChartPlaceholder({ category, percentage, colorClass }: RingChartPlaceholderProps) {
  const circumference = 2 * Math.PI * 40 // Assuming radius of 40
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  return (
    <div className="flex flex-col items-center p-4 border rounded-lg bg-card shadow-sm">
      <svg width="100" height="100" viewBox="0 0 100 100" className="transform -rotate-90">
        <circle cx="50" cy="50" r="40" strokeWidth="10" className="text-muted" fill="transparent" />
        <circle
          cx="50"
          cy="50"
          r="40"
          strokeWidth="10"
          className={colorClass} // e.g., "text-money-green-500"
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
        <text
          x="50"
          y="55"
          textAnchor="middle"
          className="fill-foreground text-lg font-semibold transform rotate-90 translate-x-[-50px] translate-y-[-50px]"
        >
          {percentage}%
        </text>
      </svg>
      <p className="mt-2 text-sm font-medium text-center">{category}</p>
    </div>
  )
}
