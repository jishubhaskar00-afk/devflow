import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function sanitizeNextPath(nextPath: string | null | undefined, fallback = "/dashboard"): string {
  if (!nextPath) return fallback;
  // Prevent open redirect: only allow single-leading-slash relative paths
  if (!nextPath.startsWith("/") || nextPath.startsWith("//") || nextPath.startsWith("/\\")) {
    return fallback;
  }
  return nextPath;
}
