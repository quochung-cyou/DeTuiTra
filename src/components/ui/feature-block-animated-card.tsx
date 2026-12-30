"use client"

import React, { useMemo } from "react"
import { cn } from "@/lib/utils"

export interface AnimatedCardProps {
  className?: string
  title?: React.ReactNode
  description?: React.ReactNode
  icons?: Array<{
    icon: React.ReactNode
    size?: "sm" | "md" | "lg"
    className?: string
  }>
}

const sizeMap = {
  sm: "h-6 w-6 sm:h-8 sm:w-8",
  md: "h-8 w-8 sm:h-12 sm:w-12",
  lg: "h-12 w-12 sm:h-16 sm:w-16",
}

export function AnimatedCard({ className, title, description, icons = [] }: AnimatedCardProps) {
  return (
    <div
      className={cn(
        "max-w-sm w-full mx-auto p-4 sm:p-6 rounded-xl border border-[rgba(255,255,255,0.10)] dark:bg-[rgba(40,40,40,0.70)] bg-gray-100 shadow-[2px_4px_16px_0px_rgba(248,248,248,0.06)_inset] group",
        className
      )}
    >
      <div
        className={cn(
          "h-auto min-h-[6rem] max-h-[10rem] rounded-xl z-40",
          "bg-neutral-300 dark:bg-[rgba(40,40,40,0.70)] [mask-image:radial-gradient(50%_50%_at_50%_50%,white_0%,transparent_100%)]"
        )}
      >
        <AnimatedIcons icons={icons} />
      </div>
      {title && (
        <h3 className="text-sm font-semibold text-gray-800 dark:text-white pt-2 pb-1">
          {title}
        </h3>
      )}
      {description && (
        <p className="text-sm font-normal text-neutral-600 dark:text-neutral-400 max-w-sm">
          {description}
        </p>
      )}
    </div>
  )
}

function AnimatedIcons({ icons }: { icons: AnimatedCardProps["icons"] }) {
  return (
    <div className="p-3 sm:p-4 overflow-hidden h-full relative flex items-center justify-center">
      <div className="flex flex-row flex-shrink-0 justify-center items-center gap-1 sm:gap-2">
        {icons.map((icon, index) => (
          <Container
            key={index}
            className={cn(
              sizeMap[icon.size || "lg"],
              "fx-bob",
              icon.className
            )}
            style={{ animationDelay: `${index * 0.15}s` }}
          >
            {icon.icon}
          </Container>
        ))}
      </div>
      <AnimatedSparkles />
    </div>
  )
}

const Container = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      `rounded-full flex items-center justify-center bg-[rgba(248,248,248,0.01)]
      shadow-[0px_0px_8px_0px_rgba(248,248,248,0.25)_inset,0px_32px_24px_-16px_rgba(0,0,0,0.40)]`,
      className
    )}
    {...props}
  />
))
Container.displayName = "Container"

const AnimatedSparkles = () => (
  <div className="h-24 sm:h-32 w-px absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 z-40 bg-gradient-to-b from-transparent via-cyan-500 to-transparent animate-move overflow-hidden">
    <div className="w-8 sm:w-10 h-20 sm:h-28 top-1/2 -translate-y-1/2 absolute left-0 overflow-hidden">
      <Sparkles />
    </div>
  </div>
)

// Pure-CSS twinkle (transform/opacity only => compositor-driven, no JS loop, no layout).
const SPARKLES = Array.from({ length: 8 }, (_, i) => ({
  top: `${(i * 37 + 11) % 100}%`,
  left: `${(i * 53 + 7) % 100}%`,
  duration: 3 + ((i * 7) % 20) / 10,
  delay: -((i * 13) % 30) / 10,
}))

const Sparkles = () => {
  const stars = useMemo(() => SPARKLES, [])
  return (
    <div className="absolute inset-0">
      {stars.map((s, i) => (
        <span
          key={`star-${i}`}
          className="fx-sparkle inline-block bg-black dark:bg-white"
          style={{
            position: "absolute", top: s.top, left: s.left, width: 2, height: 2, borderRadius: "50%", zIndex: 1,
            "--d": `${s.duration}s`, animationDelay: `${s.delay}s`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  )
}
