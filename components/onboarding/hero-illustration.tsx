"use client"

import { useTheme } from "next-themes"
import { useEffect, useState } from "react"

export function HeroIllustration() {
  const { theme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return <div className="w-64 h-64 bg-muted/20 rounded-lg animate-pulse"></div>
  }

  const isDark = theme === "dark"
  const primaryColor = isDark ? "#4ade80" : "#036704"
  const secondaryColor = isDark ? "#1e293b" : "#f0fdf4"
  const accentColor = isDark ? "#f59e0b" : "#f59e0b"
  const textColor = isDark ? "#e2e8f0" : "#1e293b"
  const bgColor = isDark ? "#0f172a" : "#ffffff"

  return (
    <div className="w-64 h-48 relative">
      {/* Background grid pattern */}
      <div
        className="absolute inset-0 rounded-lg opacity-10"
        style={{
          backgroundImage: `radial-gradient(${primaryColor}22 1px, transparent 1px)`,
          backgroundSize: "10px 10px",
        }}
      ></div>

      {/* Central AI brain with connections */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
        <svg width="180" height="180" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Brain circuit background */}
          <circle cx="100" cy="100" r="50" fill={`${primaryColor}22`} />
          <circle cx="100" cy="100" r="40" stroke={primaryColor} strokeWidth="1.5" strokeDasharray="4 2" />

          {/* AI Brain */}
          <path
            d="M100 70C113.255 70 124 80.7452 124 94C124 107.255 113.255 118 100 118C86.7452 118 76 107.255 76 94C76 80.7452 86.7452 70 100 70Z"
            fill={`${primaryColor}44`}
            stroke={primaryColor}
            strokeWidth="2"
          />
          <path
            d="M90 94C90 88.4772 94.4772 84 100 84C105.523 84 110 88.4772 110 94C110 99.5228 105.523 104 100 104C94.4772 104 90 99.5228 90 94Z"
            fill={primaryColor}
            stroke={primaryColor}
            strokeWidth="1.5"
          />

          {/* Circuit connections */}
          <path d="M100 50V70" stroke={primaryColor} strokeWidth="1.5" strokeDasharray="2 2" />
          <path d="M100 118V138" stroke={primaryColor} strokeWidth="1.5" strokeDasharray="2 2" />
          <path d="M70 94H50" stroke={primaryColor} strokeWidth="1.5" strokeDasharray="2 2" />
          <path d="M150 94H130" stroke={primaryColor} strokeWidth="1.5" strokeDasharray="2 2" />

          {/* Connection nodes */}
          <circle cx="100" cy="50" r="4" fill={primaryColor} />
          <circle cx="100" cy="138" r="4" fill={primaryColor} />
          <circle cx="50" cy="94" r="4" fill={primaryColor} />
          <circle cx="150" cy="94" r="4" fill={primaryColor} />

          {/* Mobile phone with app */}
          <rect
            x="80"
            y="138"
            width="40"
            height="60"
            rx="5"
            fill={secondaryColor}
            stroke={primaryColor}
            strokeWidth="2"
          />
          <rect x="85" y="145" width="30" height="40" rx="2" fill={bgColor} />

          {/* App content - mini chart */}
          <rect x="90" y="155" width="5" height="10" rx="1" fill={primaryColor} />
          <rect x="98" y="150" width="5" height="15" rx="1" fill={primaryColor} />
          <rect x="106" y="160" width="5" height="5" rx="1" fill={primaryColor} />

          {/* Rupee symbol */}
          <text x="97" y="180" fontSize="12" fontWeight="bold" fill={primaryColor}>
            ₹
          </text>

          {/* Home button */}
          <circle cx="100" cy="190" r="3" stroke={textColor} strokeWidth="1" fill="none" />

          {/* Growth arrow with coins */}
          <path d="M150 70L170 50" stroke={accentColor} strokeWidth="2" strokeLinecap="round" />
          <path d="M170 65V50H155" stroke={accentColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

          {/* Coins */}
          <circle cx="160" cy="70" r="8" fill={`${accentColor}88`} stroke={accentColor} strokeWidth="1.5" />
          <circle cx="170" cy="80" r="6" fill={`${accentColor}88`} stroke={accentColor} strokeWidth="1.5" />
          <circle cx="155" cy="85" r="7" fill={`${accentColor}88`} stroke={accentColor} strokeWidth="1.5" />

          {/* Floating particles */}
          <circle cx="40" cy="50" r="2" fill={primaryColor} opacity="0.6" />
          <circle cx="160" cy="40" r="2" fill={primaryColor} opacity="0.6" />
          <circle cx="30" cy="150" r="2" fill={primaryColor} opacity="0.6" />
          <circle cx="170" cy="130" r="2" fill={primaryColor} opacity="0.6" />
          <circle cx="65" cy="170" r="2" fill={primaryColor} opacity="0.6" />
          <circle cx="140" cy="160" r="2" fill={primaryColor} opacity="0.6" />
        </svg>
      </div>
    </div>
  )
}
