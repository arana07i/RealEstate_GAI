import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none active:scale-[0.98]",
  {
    variants: {
      variant: {
        primary: "bg-accent text-black hover:bg-accent-hover shadow-sm hover:shadow-md hover:shadow-accent/10 font-semibold",
        secondary: "bg-surface-hover text-text-primary hover:bg-surface-active border border-border-default",
        outline: "border border-border-default bg-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary hover:border-border-hover",
        ghost: "bg-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary",
        danger: "bg-error text-white hover:bg-red-600 shadow-sm",
        premium: "bg-gradient-to-r from-accent to-amber-400 text-black shadow-md hover:shadow-lg hover:shadow-accent/20 font-semibold",
        accent: "bg-primary text-white hover:bg-primary-dark shadow-sm hover:shadow-md hover:shadow-primary/20 font-semibold",
      },
      size: {
        sm: "px-3 py-1.5 text-xs rounded-md",
        md: "px-4 py-2 text-sm rounded-lg",
        lg: "px-6 py-3 text-base rounded-xl",
        xl: "px-8 py-4 text-lg rounded-xl",
        icon: "h-10 w-10 p-0 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);
