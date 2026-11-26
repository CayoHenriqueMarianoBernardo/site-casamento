import { ChevronDown } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

const fieldBase =
  "w-full rounded-md border border-olive/25 bg-linen/80 px-3.5 text-[0.95rem] text-ink placeholder:text-ink-soft transition-colors focus:border-olive focus:bg-white focus:outline-none focus:ring-2 focus:ring-sage/30 disabled:opacity-60 aria-invalid:border-danger/70";

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input data-slot="input" className={cn(fieldBase, "h-11", className)} {...props} />;
}

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea data-slot="textarea" className={cn(fieldBase, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}

function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select data-slot="select" className={cn(fieldBase, "h-11 appearance-none pr-9", className)} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-olive" aria-hidden />
    </div>
  );
}

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn("mb-1.5 block text-[0.7rem] font-medium uppercase tracking-[0.18em] text-olive", className)}
      {...props}
    />
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p className="mt-1.5 text-sm text-danger" role="alert">
      {messages[0]}
    </p>
  );
}

export { Input, Textarea, NativeSelect, Label, FieldError };
