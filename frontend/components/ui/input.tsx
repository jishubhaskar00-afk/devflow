import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError = false, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "flex h-10 w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground",
          "placeholder:text-muted/80 transition-colors duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:border-primary",
          "disabled:cursor-not-allowed disabled:opacity-50",
          hasError
            ? "border-error focus-visible:ring-error/40 focus-visible:border-error"
            : "border-border",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
