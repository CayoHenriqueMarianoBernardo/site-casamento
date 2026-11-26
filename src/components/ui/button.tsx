import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-sans text-[0.74rem] font-medium uppercase tracking-[0.2em] transition-all duration-300 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-olive text-ivory shadow-soft hover:bg-forest",
        gold: "bg-gold text-forest shadow-soft hover:bg-gold-soft",
        outline: "border border-olive/50 text-olive hover:border-olive hover:bg-olive hover:text-ivory",
        "outline-light": "border border-ivory/50 text-ivory hover:bg-ivory hover:text-forest",
        ghost: "text-olive hover:bg-sage-mist",
        danger: "bg-danger text-ivory hover:bg-danger/90",
        link: "text-sm normal-case tracking-normal text-olive underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 rounded-full px-6",
        sm: "h-9 rounded-full px-4 text-[0.68rem]",
        lg: "h-13 rounded-full px-8",
        icon: "size-10 rounded-full",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
