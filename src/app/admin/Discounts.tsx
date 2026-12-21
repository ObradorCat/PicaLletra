"use client";

import { useCallback, useEffect, useState } from "react";
import { date, eur, type AdminApi } from "./api";

interface Discount {
  id: string;
  status: "active" | "archived";
  code: string | null;
  description: string;
  type: "percentage" | "flat" | "flat_per_seat";
  amount: string;
  currency_code: string | null;
  recur: boolean;
  maximum_recurring_intervals: number | null;
  usage_limit: number | null;
  times_used: number;
  expires_at: string | null;
}

function value(d: Discount): string {
  return d.type === "percentage" ? `${Number(d.amount)}%` : eur(Number(d.amount), d.currency_code ?? "EUR");
}

function duration(d: Discount): string {
  if (!d.recur) return "només el primer pagament";
  if (d.maximum_recurring_intervals === null) return "sempre";
  return `${d.maximum_recurring_intervals} pagaments`;
}

export function Discounts({ api }: { api: AdminApi }) {
  const [discounts, setDiscounts] = useState<Discount[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api<{ discounts: Discount[] }>("discounts")
      .then((d) => {
        setDiscounts(d.discounts);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [api]);
  useEffect(load, [load]);

  async function toggle(d: Discount) {
    const archive = d.status === "active";
    if (archive && !window.confirm(`Desactivar el codi ${d.code}? Ja no es podrà fer servir.`)) return;
    try {
      await api("discounts", { action: archive ? "archive" : "activate", id: d.id });
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="space-y-5">
      <NewDiscount api={api} onCreated={load} />
      {error && <p className="pl-card p-4 font-semibold">{error}</p>}
      {!discounts && !error && <p className="pl-card p-4">Carregant codis…</p>}
      {discounts && (
        <div className="pl-card overflow-x-auto p-2">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-tinta/70">
                <th className="p-2">Codi</th>
                <th className="p-2">Descompte</th>
                <th className="p-2">Durada</th>
                <th className="p-2 text-right">Usos</th>
                <th className="p-2">Caduca</th>
                <th className="p-2">Nota</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {discounts.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-tinta/70">
                    Encara no hi ha cap codi.
                  </td>
                </tr>
              )}
              {discounts.map((d) => (
                <tr key={d.id} className={`border-t border-tinta/20 ${d.status === "archived" ? "opacity-50" : ""}`}>
                  <td className="p-2 font-mono font-bold">{d.code ?? "—"}</td>
                  <td className="p-2">{value(d)}</td>
                  <td className="p-2">{duration(d)}</td>
                  <td className="p-2 text-right tabular-nums">
                    {d.times_used}
                    {d.usage_limit !== null && ` / ${d.usage_limit}`}
                  </td>
                  <td className="p-2">{d.expires_at ? date(d.expires_at) : "mai"}</td>
                  <td className="p-2">{d.description}</td>
                  <td className="p-2 text-right">
                    <button type="button" className="pl-chip" onClick={() => toggle(d)}>
                      {d.status === "active" ? "Desactiva" : "Reactiva"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function NewDiscount({ api, onCreated }: { api: AdminApi; onCreated: () => void }) {
  const [form, setForm] = useState({
    code: "",
    description: "",
    type: "percentage",
    amount: "20",
    months: "1",
    usageLimit: "",
    expiresAt: "",
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await api("discounts", {
        action: "create",
        code: form.code,
        description: form.description || `Codi ${form.code.toUpperCase()}`,
        type: form.type,
        amount: Number(form.amount),
        months: form.months === "always" ? null : Number(form.months),
        usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
        expiresAt: form.expiresAt ? `${form.expiresAt}T23:59:59` : null,
      });
      setMessage(`Codi ${form.code.toUpperCase()} creat. Ja es pot fer servir al pagament.`);
      setForm({ ...form, code: "", description: "" });
      onCreated();
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const input = "rounded-lg border-2 border-tinta bg-white px-2 py-1";
  return (
    <form onSubmit={submit} className="pl-card space-y-3 p-4">
      <h2 className="font-bold">Nou codi de descompte</h2>
      <p className="text-sm text-tinta/70">
        Es crea a Paddle i la gent l&apos;escriu quan paga el Premium.
      </p>
      <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 font-semibold">
          Codi
          <input
            required
            value={form.code}
            onChange={set("code")}
            pattern="[A-Za-z0-9]{2,32}"
            title="Només lletres i números"
            placeholder="NADAL26"
            className={`${input} font-mono uppercase`}
          />
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Tipus
          <select value={form.type} onChange={set("type")} className={input}>
            <option value="percentage">Percentatge</option>
            <option value="flat">Euros</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          {form.type === "percentage" ? "Percentatge (%)" : "Euros de descompte"}
          <input
            required
            type="number"
            min={form.type === "percentage" ? 1 : 0.01}
            max={form.type === "percentage" ? 100 : 1000}
            step={form.type === "percentage" ? 1 : 0.01}
            value={form.amount}
            onChange={set("amount")}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Durant
          <select value={form.months} onChange={set("months")} className={input}>
            <option value="1">El primer pagament</option>
            <option value="2">2 pagaments</option>
            <option value="3">3 pagaments</option>
            <option value="6">6 pagaments</option>
            <option value="12">12 pagaments</option>
            <option value="always">Sempre</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Màxim d&apos;usos (buit = sense límit)
          <input type="number" min={1} value={form.usageLimit} onChange={set("usageLimit")} className={input} />
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Caduca (opcional)
          <input type="date" value={form.expiresAt} onChange={set("expiresAt")} className={input} />
        </label>
        <label className="flex flex-col gap-1 font-semibold sm:col-span-2">
          Nota interna
          <input value={form.description} onChange={set("description")} placeholder="Campanya de Nadal" className={input} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="pl-btn pl-btn-mel">
          {busy ? "Creant…" : "Crea el codi"}
        </button>
        {message && <p className="text-sm font-semibold">{message}</p>}
      </div>
    </form>
  );
}
