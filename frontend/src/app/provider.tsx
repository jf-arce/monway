import { QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { LazyMotion, MotionConfig } from "motion/react"
import type { ReactNode } from "react"
import { queryClient } from "@/lib/query-client"

const loadMotionFeatures = () => import("@/app/motion-features").then((module) => module.default)

function AppProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <LazyMotion features={loadMotionFeatures} strict>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </LazyMotion>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}

export { AppProvider }
