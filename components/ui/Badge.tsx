"use client";

import { HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva(
  "inline-flex items-center justify-center gap-1 font-medium transition-all duration-200",
  {
    variants: {
      variant: {
        verified: "bg-success-bg text-success",
        premium: "bg-accent/10 text-accent",
        new: "bg-info-bg text-info",
        sold: "bg-error-bg text-error",
        success: "bg-success-bg text-success",
        warning: "bg-warning-bg text-warning",
        info: "bg-info-bg text-info",
        outline: "bg-transparent border border-border-default text-text-secondary",
        solid: "bg-surface-hover text-text-primary",
        ghost: "bg-transparent text-text-tertiary",
        accent: "bg-accent/10 text-accent",
        surface: "bg-surface-hover text-text-primary",
      },
      size: {
        xs: "px-2 py-0.5 text-[10px] rounded-full",
        sm: "px-2 py-0 text-xs rounded",
        md: "px-2.5 py-0.5 text-xs rounded-full",
        lg: "px-3 py-1 text-sm rounded-full",
      },
    },
    defaultVariants: {
      variant: "outline",
      size: "md",
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant, size, dot, children, ...props }, ref) => {
    return (
      <span
        className={cn(
          badgeVariants({ variant, size }),
          dot && "pl-1.5",
          className
        )}
        ref={ref}
        {...props}
      >
        {dot && <span className="block h-1.5 w-1.5 rounded-full bg-current" />}
        {children}
      </span>
    );
  }
);

Badge.displayName = "Badge";

export { Badge, badgeVariants };
