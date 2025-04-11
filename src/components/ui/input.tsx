
import * as React from "react"
import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-base text-[#060520] ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-[#0c111d] focus-visible:ring-1 focus-visible:ring-ring focus-visible:shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]",
          "gap-2 items-center box-shadow-xs transition-all duration-150 ease-in-out placeholder:text-gray-400",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
