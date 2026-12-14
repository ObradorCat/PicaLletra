"use client";

import { minutes, remainingSeconds, type Usage } from "@/lib/plans";

/** Barra amb els minuts gastats aquest mes. */
export function UsageMeter({ usage, compact = false }: { usage: Usage; compact?: boolean }) {
  const used = minutes(usage.usedSeconds);
  const limit = Math.round(usage.limitSeconds / 60);
  const left = Math.floor(remainingSeconds(usage) / 60);
  const fraction = usage.limitSeconds ? Math.min(1, usage.usedSeconds / usage.limitSeconds) : 1;
  const low = fraction >= 0.85;

  return (
    <div className={compact ? "w-36" : "w-full"} title={`Et queden ${left} min aquest mes`}>
      <div className="flex items-baseline justify-between gap-2 text-xs font-semibold">
        <span>
          {used} de {limit} min
        </span>
        {!compact && <span className="text-tinta/70">aquest mes</span>}
      </div>
      <div
        className="mt-1 h-2.5 overflow-hidden rounded-full border-2 border-tinta bg-crema-2"
        role="meter"
        aria-label="Minuts de transcripció gastats aquest mes"
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={used}
      >
        <div className={`h-full ${low ? "bg-bitxo" : "bg-mel"}`} style={{ width: `${Math.round(fraction * 100)}%` }} />
      </div>
    </div>
  );
}
