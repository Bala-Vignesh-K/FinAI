"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

export default function OnboardingIntro() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [showImage, setShowImage] = useState(false)

  const introSteps = [
    {
      text: "Hi, I am your Money Pal",
      duration: 2500,
    },
    {
      text: "I can help you track your expenses automatically",
      duration: 3000,
    },
    {
      text: "Set and achieve your financial goals",
      duration: 3000,
    },
    {
      text: "Get AI-powered insights on your spending",
      duration: 3000,
    },
    {
      text: "Connect your Gmail to auto-detect bank transactions",
      duration: 3000,
    },
    {
      text: "Let's get started on your financial journey!",
      duration: 2500,
    },
  ]

  useEffect(() => {
    if (currentStep < introSteps.length) {
      const timer = setTimeout(() => {
        setCurrentStep((prev) => prev + 1)
      }, introSteps[currentStep].duration)

      // Show image after first step
      if (currentStep === 1) {
        setShowImage(true)
      }

      return () => clearTimeout(timer)
    } else {
      // Navigate to step-1 after all steps complete
      const finalTimer = setTimeout(() => {
        router.push("/onboarding/step-1")
      }, 1000)
      return () => clearTimeout(finalTimer)
    }
  }, [currentStep, router])

  return (
    <>
      <style jsx>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeOutUp {
          from {
            opacity: 1;
            transform: translateY(0);
          }
          to {
            opacity: 0;
            transform: translateY(-20px);
          }
        }

        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.8) translateY(20px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        @keyframes float {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-10px);
          }
        }

        @keyframes floatCoin {
          0%,
          100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-20px) rotate(10deg);
          }
        }

        @keyframes floatCard {
          0%,
          100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-15px) rotate(-10deg);
          }
        }

        @keyframes pulse {
          0%,
          100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.02);
          }
        }

        @keyframes bgPulse1 {
          0%,
          100% {
            transform: scale(1);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.2);
            opacity: 0.5;
          }
        }

        @keyframes bgPulse2 {
          0%,
          100% {
            transform: scale(1.2);
            opacity: 0.5;
          }
          50% {
            transform: scale(1);
            opacity: 0.3;
          }
        }

        .animate-fade-in-up {
          animation: fadeInUp 0.6s ease-out forwards;
        }

        .animate-scale-in {
          animation: scaleIn 0.8s ease-out forwards;
        }

        .animate-float {
          animation: float 3s ease-in-out infinite;
        }

        .animate-float-coin {
          animation: floatCoin 2s ease-in-out infinite;
        }

        .animate-float-card {
          animation: floatCard 2.5s ease-in-out infinite 0.5s;
        }

        .animate-pulse-text {
          animation: pulse 2s ease-in-out infinite;
        }

        .animate-bg-pulse-1 {
          animation: bgPulse1 4s ease-in-out infinite;
        }

        .animate-bg-pulse-2 {
          animation: bgPulse2 4s ease-in-out infinite;
        }
      `}</style>

      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-money-green-50 via-white to-money-green-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-money-green-950/20 p-4 overflow-hidden">
        <div className="w-full max-w-md relative">
          {/* Animated background circles */}
          <div className="absolute -top-20 -left-20 w-40 h-40 bg-money-green-200/30 dark:bg-money-green-800/20 rounded-full blur-3xl animate-bg-pulse-1" />
          <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-money-green-300/30 dark:bg-money-green-700/20 rounded-full blur-3xl animate-bg-pulse-2" />

          {/* Logo */}
          <div className="flex justify-center mb-8 animate-fade-in-up">
            <img src="/moneypal-logo.png" alt="MoneyPal" className="w-32 h-auto" />
          </div>

          {/* Animated Image */}
          {showImage && (
            <div className="flex justify-center mb-8 animate-scale-in">
              <div className="relative animate-float">
                <img src="/onboarding-step-1.png" alt="Money Pal" className="w-64 h-auto rounded-2xl shadow-2xl" />
                {/* Floating coins animation */}
                <div className="absolute -top-4 -right-4 text-4xl animate-float-coin">💰</div>
                <div className="absolute -bottom-4 -left-4 text-3xl animate-float-card">💳</div>
              </div>
            </div>
          )}

          {/* Text Animation */}
          <div className="min-h-[120px] flex items-center justify-center">
            {currentStep < introSteps.length && (
              <div key={currentStep} className="text-center animate-fade-in-up">
                <h1 className="text-2xl sm:text-3xl font-bold text-money-green-700 dark:text-money-green-300 px-4 animate-pulse-text">
                  {introSteps[currentStep].text}
                </h1>
              </div>
            )}
          </div>

          {/* Progress dots */}
          <div className="flex justify-center gap-2 mt-8">
            {introSteps.map((_, index) => (
              <div
                key={index}
                className={`h-2 rounded-full transition-all duration-300 ${
                  index === currentStep
                    ? "w-8 bg-money-green-500"
                    : index < currentStep
                      ? "w-2 bg-money-green-400"
                      : "w-2 bg-gray-300 dark:bg-gray-700"
                }`}
                style={{
                  animation: `fadeInUp 0.3s ease-out ${index * 0.1}s forwards`,
                  opacity: 0,
                }}
              />
            ))}
          </div>

          {/* Skip button */}
          <button
            onClick={() => router.push("/onboarding/step-1")}
            className="absolute top-4 right-4 text-sm text-gray-500 hover:text-money-green-600 dark:text-gray-400 dark:hover:text-money-green-400 transition-colors animate-fade-in-up"
            style={{ animationDelay: "1s" }}
          >
            Skip
          </button>
        </div>
      </div>
    </>
  )
}
