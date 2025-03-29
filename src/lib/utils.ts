
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { toast } from "@/hooks/use-toast"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const copyToClipboard = (text: string, successMessage: string = "Copied to clipboard") => {
  navigator.clipboard.writeText(text);
  toast({
    title: "Copied",
    description: successMessage,
  });
}
