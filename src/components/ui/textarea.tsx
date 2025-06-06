import * as React from "react"
import { cn } from "@/lib/utils"

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-md border border-[#eaecf0] bg-white px-3 py-2 text-sm text-[#060520] ring-offset-background placeholder:text-gray-400 focus-visible:outline-none focus-visible:shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_2px_rgba(138,163,217,0.5)] disabled:cursor-not-allowed disabled:opacity-50 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]",
          "gap-2 items-center transition-all duration-150 ease-in-out",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
