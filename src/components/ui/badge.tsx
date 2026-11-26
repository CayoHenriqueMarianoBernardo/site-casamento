import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.62rem] font-medium uppercase tracking-[0.16em]",
  {
    variants: {
      variant: {
        default: "bg-sage-mist text-olive-deep",
        olive: "bg-olive text-ivory",
        gold: "bg-gold-soft/70 text-forest",
        outline: "border border-olive/40 text-olive",
        muted: "bg-ink/5 text-ink-soft",
        danger: "bg-danger/10 text-danger",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge };
