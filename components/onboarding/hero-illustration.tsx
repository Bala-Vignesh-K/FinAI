"use client"

export function HeroIllustration() {
  return (
    <div className="w-full h-48 flex items-center justify-center bg-gradient-to-br from-[#036704]/5 to-[#036704]/10 rounded-xl overflow-hidden relative">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <svg width="100%" height="100%" viewBox="0 0 400 200" className="w-full h-full">
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" className="text-[#036704]" />
        </svg>
      </div>

      {/* Main Illustration */}
      <div className="relative z-10 flex items-center justify-center space-x-8">
        {/* Phone/App Icon */}
        <div className="relative">
          <div className="w-16 h-24 bg-background border-2 border-[#036704]/20 rounded-lg shadow-lg flex flex-col items-center justify-center space-y-1">
            {/* Screen */}
            <div className="w-12 h-16 bg-gradient-to-b from-[#036704]/10 to-[#036704]/5 rounded-md flex flex-col items-center justify-center space-y-1">
              {/* Chart bars */}
              <div className="flex items-end space-x-1">
                <div className="w-1 h-3 bg-[#036704] rounded-full"></div>
                <div className="w-1 h-5 bg-[#036704] rounded-full"></div>
                <div className="w-1 h-2 bg-[#036704] rounded-full"></div>
                <div className="w-1 h-4 bg-[#036704] rounded-full"></div>
              </div>
              {/* Dollar sign */}
              <div className="text-[#036704] text-xs font-bold">₹</div>
            </div>
          </div>

          {/* Floating elements around phone */}
          <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
            <div className="w-2 h-2 bg-[#036704] rounded-full"></div>
          </div>
          <div className="absolute -bottom-1 -left-2 w-4 h-4 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
            <div className="w-1 h-1 bg-blue-500 rounded-full"></div>
          </div>
        </div>

        {/* AI Brain/Circuit */}
        <div className="relative">
          <div className="w-20 h-20 relative">
            {/* Central circle */}
            <div className="absolute inset-4 bg-gradient-to-br from-[#036704] to-[#025a03] rounded-full shadow-lg flex items-center justify-center">
              <div className="text-white text-lg font-bold">AI</div>
            </div>

            {/* Connecting nodes */}
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-[#036704]/60 rounded-full"></div>
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-[#036704]/60 rounded-full"></div>
            <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-3 h-3 bg-[#036704]/60 rounded-full"></div>
            <div className="absolute right-0 top-1/2 transform -translate-y-1/2 w-3 h-3 bg-[#036704]/60 rounded-full"></div>

            {/* Connection lines */}
            <div className="absolute top-3 left-1/2 w-px h-4 bg-[#036704]/30 transform -translate-x-1/2"></div>
            <div className="absolute bottom-3 left-1/2 w-px h-4 bg-[#036704]/30 transform -translate-x-1/2"></div>
            <div className="absolute left-3 top-1/2 w-4 h-px bg-[#036704]/30 transform -translate-y-1/2"></div>
            <div className="absolute right-3 top-1/2 w-4 h-px bg-[#036704]/30 transform -translate-y-1/2"></div>
          </div>
        </div>

        {/* Money/Growth Arrow */}
        <div className="relative">
          <div className="flex flex-col items-center space-y-2">
            {/* Upward arrow */}
            <div className="relative">
              <div className="w-1 h-12 bg-gradient-to-t from-[#036704]/60 to-[#036704] rounded-full"></div>
              <div className="absolute -top-1 left-1/2 transform -translate-x-1/2">
                <div className="w-0 h-0 border-l-2 border-r-2 border-b-4 border-l-transparent border-r-transparent border-b-[#036704]"></div>
              </div>
            </div>

            {/* Coins/Money stack */}
            <div className="flex space-x-1">
              <div className="w-4 h-4 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full shadow-sm"></div>
              <div className="w-4 h-4 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full shadow-sm -ml-2"></div>
              <div className="w-4 h-4 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full shadow-sm -ml-2"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating particles */}
      <div className="absolute top-4 left-8 w-2 h-2 bg-[#036704]/20 rounded-full animate-pulse"></div>
      <div
        className="absolute bottom-6 right-12 w-1 h-1 bg-[#036704]/30 rounded-full animate-pulse"
        style={{ animationDelay: "1s" }}
      ></div>
      <div
        className="absolute top-8 right-8 w-1.5 h-1.5 bg-[#036704]/25 rounded-full animate-pulse"
        style={{ animationDelay: "2s" }}
      ></div>
    </div>
  )
}
