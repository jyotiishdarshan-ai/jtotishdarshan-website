import type { ReactNode } from "react";

export function AuthHeading({ title, step, children }: { title: string; step?: string; children?: ReactNode }) {
  return (
    <div className="mb-7">
      {step && <p className="mb-2 text-sm font-medium text-gold-text">{step}</p>}
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      {children && <div className="mt-2 text-muted-foreground">{children}</div>}
    </div>
  );
}
