"use client";

import { useEffect, useState } from "react";
import { eur, mins, type AdminApi } from "./api";

interface Stats {
  users_total: number;
  users_this_month: number;
  users_active_this_month: number;
  premium_paying: number;
  premium_gifted: number;
  blocked: number;
  seconds_this_month: number;
  videos_this_month: number;
  failed_this_month: number;
  revenue_this_month: Record<string, number>;
  daily: { day: string; signups: number; videos: number; seconds: number }[];
  monthly_seconds: { month: string; seconds: number }[];
}

export function Overview({ api }: { api: AdminApi }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ stats: Stats }>("stats")
      .then((d) => setStats(d.stats))
      .catch((e: Error) => setError(e.message));
  }, [api]);

  if (error) return <p className="pl-card p-4 font-semibold">{error}</p>;
  if (!stats) return <p className="pl-card p-4">Carregant xifres…</p>;

  const revenue = Object.entries(stats.revenue_this_month);
  // Cost aproximat de Groq (Whisper): ~0,11 $ per hora d'àudio.
  const groqCost = (Number(stats.seconds_this_month) / 3600) * 0.11;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Usuaris" value={stats.users_total} hint={`+${stats.users_this_month} aquest mes`} />
        <Tile label="Actius aquest mes" value={stats.users_active_this_month} hint="han transcrit alguna cosa" />
        <Tile
          label="Premium"
          value={stats.premium_paying + stats.premium_gifted}
          hint={`${stats.premium_paying} pagant · ${stats.premium_gifted} regalats`}
        />
        <Tile
          label="Ingressos aquest mes"
          value={revenue.length ? revenue.map(([c, v]) => eur(v, c)).join(" + ") : eur(0)}
          hint="amb IVA, abans de comissions"
        />
        <Tile label="Minuts transcrits" value={mins(stats.seconds_this_month)} hint={`aquest mes · uns ${groqCost.toLocaleString("ca-ES", { maximumFractionDigits: 2 })} $ de Groq`} />
        <Tile label="Vídeos transcrits" value={stats.videos_this_month} hint="aquest mes" />
        <Tile label="Trossos fallats" value={stats.failed_this_month} hint="aquest mes (minuts retornats)" />
        <Tile label="Comptes blocats" value={stats.blocked} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Bars
          title="Registres, últims 30 dies"
          data={stats.daily.map((d) => ({ key: d.day, value: d.signups, label: `${d.day}: ${d.signups} registres` }))}
        />
        <Bars
          title="Minuts transcrits, últims 30 dies"
          data={stats.daily.map((d) => ({
            key: d.day,
            value: Math.ceil(Number(d.seconds) / 60),
            label: `${d.day}: ${mins(d.seconds)} · ${d.videos} vídeos`,
          }))}
        />
      </div>

      {stats.monthly_seconds.length > 0 && (
        <div className="pl-card p-4">
          <h2 className="mb-2 font-bold">Minuts per mes</h2>
          <table className="w-full text-sm">
            <tbody>
              {stats.monthly_seconds.map((m) => (
                <tr key={m.month} className="border-t border-tinta/20">
                  <td className="py-1">
                    {new Date(m.month).toLocaleDateString("ca-ES", { month: "long", year: "numeric" })}
                  </td>
                  <td className="py-1 text-right font-semibold tabular-nums">{mins(m.seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Tile({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="pl-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-tinta/70">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-tinta/70">{hint}</p>}
    </div>
  );
}

/** Barres senzilles per dia. Cada barra té el valor al títol (passant-hi el ratolí). */
function Bars({ title, data }: { title: string; data: { key: string; value: number; label: string }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="pl-card p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="font-bold">{title}</h2>
        <span className="text-sm font-semibold tabular-nums">{total.toLocaleString("ca-ES")} en total</span>
      </div>
      <div className="flex h-32 items-end gap-[3px]" role="img" aria-label={`${title}: ${total} en total`}>
        {data.map((d) => (
          <div
            key={d.key}
            title={d.label}
            className="flex-1 rounded-t-sm bg-bitxo"
            style={{ height: `${d.value ? Math.max(4, (d.value / max) * 100) : 1}%`, opacity: d.value ? 1 : 0.25 }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-tinta/70">
        <span>fa 30 dies</span>
        <span>avui</span>
      </div>
    </div>
  );
}
