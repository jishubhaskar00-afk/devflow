import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "primary" | "success" | "warning" | "error" | "secondary";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const styles: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    primary: "bg-primary/15 text-primary border border-primary/25",
    secondary: "bg-secondary/15 text-secondary border border-secondary/25",
    success: "bg-success/15 text-success border border-success/25",
    warning: "bg-warning/15 text-warning border border-warning/25",
    error: "bg-error/15 text-error border border-error/25",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}
