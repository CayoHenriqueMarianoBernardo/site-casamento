import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 border-b border-olive/15 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="eyebrow text-[0.62rem] text-olive">{eyebrow}</p>}
        <h1 className="mt-1 text-4xl text-forest sm:text-5xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ className, children, title, description }: { className?: string; children: React.ReactNode; title?: string; description?: string }) {
  return (
    <section className={cn("rounded-lg bg-white/70 p-5 shadow-soft ring-1 ring-olive/10 sm:p-6", className)}>
      {title && (
        <header className="mb-5">
          <h2 className="text-2xl text-forest">{title}</h2>
          {description && <p className="mt-1 text-sm text-ink-soft">{description}</p>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Notice({ tone = "success", children }: { tone?: "success" | "error"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-md px-4 py-2.5 text-sm", tone === "success" ? "bg-sage-mist text-olive-deep" : "bg-danger/10 text-danger")}
    >
      {children}
    </p>
  );
}

export const RESERVATION_STATUS = {
  ACTIVE: { label: "Ativa", variant: "olive" as const },
  RECEIVED: { label: "Recebido", variant: "gold" as const },
  CANCELLED: { label: "Cancelada", variant: "muted" as const },
};

export const GIFT_STATUS = {
  PUBLISHED: { label: "Publicado", variant: "default" as const },
  HIDDEN: { label: "Oculto", variant: "muted" as const },
  ARCHIVED: { label: "Arquivado", variant: "outline" as const },
};
