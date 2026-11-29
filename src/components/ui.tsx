import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Check, Info } from "lucide-react";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const variants = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 shadow-xs",
  secondary:
    "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 active:scale-[0.99] shadow-xs",
  accent:
    "inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 active:scale-[0.99] shadow-xs border border-amber-600/10",
  ghost:
    "inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700 transition hover:bg-rose-100 hover:text-rose-800 shadow-xs",
};

const sizes = {
  sm: "px-3 py-1.5 text-xs rounded-lg",
  md: "px-4 py-2.5 text-sm rounded-xl",
  lg: "px-5 py-3 text-base rounded-xl",
};

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
}: {
  href: string;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={cn(variants[variant], sizes[size], className)}>
      {children}
    </Link>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  loading,
  ...props
}: ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
}) {
  return (
    <button
      className={cn(variants[variant], sizes[size], className, loading && "opacity-70 cursor-not-allowed")}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? (
        <>
          <Spinner size={16} />
          <span>Processando...</span>
        </>
      ) : (
        props.children
      )}
    </button>
  );
}

export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={cn("animate-spin text-current", className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

export function Card({
  className,
  highlight = false,
  children,
}: {
  className?: string;
  highlight?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition",
        highlight && "border-amber-400/80 ring-1 ring-amber-400/20",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
  dot = false,
  icon,
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "info" | "danger";
  dot?: boolean;
  icon?: ReactNode;
}) {
  const tones = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    success: "bg-emerald-50 text-emerald-800 border-emerald-200/70",
    warning: "bg-amber-50 text-amber-900 border-amber-200/80",
    info: "bg-sky-50 text-sky-800 border-sky-200/70",
    danger: "bg-rose-50 text-rose-800 border-rose-200/70",
  };

  const dotColors = {
    neutral: "bg-slate-400",
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    info: "bg-sky-500",
    danger: "bg-rose-500",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight shadow-2xs",
        tones[tone],
      )}
    >
      {dot ? <span className={cn("h-1.5 w-1.5 rounded-full", dotColors[tone])} /> : null}
      {icon ? <span className="shrink-0">{icon}</span> : null}
      {children}
    </span>
  );
}

export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-slate-500 leading-normal">{hint}</span> : null}
    </label>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="space-y-1.5">
      {eyebrow ? (
        <p className="text-xs font-bold uppercase tracking-wider text-amber-600">{eyebrow}</p>
      ) : null}
      <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{title}</h2>
      {description ? <p className="max-w-2xl text-sm leading-relaxed text-slate-600">{description}</p> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: string | number;
  description?: string;
  icon?: ReactNode;
}) {
  return (
    <Card className="flex items-start justify-between gap-4 p-5">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="text-2xl font-bold tracking-tight text-slate-900">{value}</p>
        {description ? <p className="text-xs text-slate-500">{description}</p> : null}
      </div>
      {icon ? (
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700">
          {icon}
        </div>
      ) : null}
    </Card>
  );
}

export function ProgressStepper({
  steps,
}: {
  steps: Array<{
    title: string;
    description: string;
    status: "completed" | "current" | "upcoming";
  }>;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, index) => {
        const isCompleted = step.status === "completed";
        const isCurrent = step.status === "current";
        return (
          <div
            key={step.title}
            className={cn(
              "relative rounded-xl border p-4 transition",
              isCompleted && "border-emerald-200 bg-emerald-50/50 text-emerald-950",
              isCurrent && "border-amber-400 bg-amber-50/40 text-amber-950 ring-1 ring-amber-400/30",
              !isCompleted && !isCurrent && "border-slate-200 bg-white text-slate-600 opacity-60",
            )}
          >
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                  isCompleted && "bg-emerald-600 text-white",
                  isCurrent && "bg-amber-500 text-slate-950",
                  !isCompleted && !isCurrent && "bg-slate-200 text-slate-600",
                )}
              >
                {isCompleted ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : index + 1}
              </span>
              <p className="font-semibold text-sm">{step.title}</p>
            </div>
            <p className="mt-2 text-xs leading-relaxed opacity-80">{step.description}</p>
          </div>
        );
      })}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center sm:p-12">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-600">
        {icon ?? <Info className="h-6 w-6" />}
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-slate-500">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
