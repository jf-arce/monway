import * as React from "react"
import { cn } from "cn"

function Title({
  as: Heading = "h1",
  className,
  ...props
}: React.ComponentProps<"h1"> & { as?: "h1" | "h2" }) {
  return (
    <Heading
      data-slot="title"
      className={cn("text-[22px] font-bold md:text-[32px]", className)}
      {...props}
    />
  )
}

export { Title }
