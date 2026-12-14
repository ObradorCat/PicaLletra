"use client";

import { useCallback, useEffect, useState } from "react";
import { date, eur, type AdminApi } from "./api";

interface Affiliate {
  id: string;
  name: string;
  code: string;
  contact: string | null;
  user_id: string | null;
  user_email: string | null;
  reward_months: number;
  paddle_discount_id: string | null;
  active: boolean;
  notes: string | null;
  created_at: string;
  stats: { signups: number; premium_now: number; first_payments: number; revenue_cents: number } | null;
}

interface Data {
  affiliates: Affiliate[];
  paddle: boolean;
  defaults: { discount: { percent: number; months: number }; rewardMonths: number };
}

export function Influencers({ api }: { api: AdminApi }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api<Data>("affiliates")
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [api]);
  useEffect(load, [load]);

  if (error) return <p className="pl-card p-4 font-semibold">{error}</p>;
  if (!data) return <p className="pl-card p-4">Carregant influencers…</p>;

  return (
    <div className="space-y-5">
      <div className="pl-card p-4 text-sm">
        <p className="font-bold">Com funciona</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>
            Cada influencer té un enllaç <span className="font-mono">picalletra.cat/r/codi</span> i un codi de descompte
            amb el mateix nom.
          </li>
          <li>
            Els seus seguidors tenen un <strong>{data.defaults.discount.percent}% de descompte</strong> els{" "}
            {data.defaults.discount.months} primers mesos de Premium.
          </li>
          <li>
            Per cada persona que porta i es fa Premium, l&apos;influencer guanya <strong>mesos de Premium gratis</strong>{" "}
            al seu compte (se li sumen sols).
          </li>
        </ul>
        {!data.paddle && (
          <p className="mt-2 font-semibold">
            Paddle encara no està configurat: els influencers es creen sense codi de descompte (el podràs afegir després).
          </p>
        )}
      </div>

      <NewInfluencer api={api} defaults={data.defaults} onCreated={load} />

      <div className="grid gap-4 md:grid-cols-2">
        {data.affiliates.length === 0 && <p className="pl-card p-4">Encara no hi ha cap influencer.</p>}
        {data.affiliates.map((a) => (
          <InfluencerCard key={a.id} affiliate={a} api={api} paddle={data.paddle} onChanged={load} />
        ))}
      </div>
    </div>
  );
}

function NewInfluencer({
  api,
  defaults,
  onCreated,
}: {
  api: AdminApi;
  defaults: Data["defaults"];
  onCreated: () => void;
}) {
  const empty = { name: "", code: "", contact: "", email: "", rewardMonths: String(defaults.rewardMonths) };
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setForm((f) => ({
      ...f,
      [k]: v,
      // Proposem el codi a partir del nom, mentre no l'hagis tocat.
      ...(k === "name" && (f.code === "" || f.code === slug(f.name)) ? { code: slug(v) } : {}),
    }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await api("affiliates", {
        action: "create",
        name: form.name,
        code: form.code,
        contact: form.contact,
        email: form.email,
        rewardMonths: Number(form.rewardMonths),
      });
      setMessage(`${form.name} donat d'alta.`);
      setForm(empty);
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
      <h2 className="font-bold">Nou influencer</h2>
      <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <label className="flex flex-col gap-1 font-semibold">
          Nom
          <input required value={form.name} onChange={set("name")} placeholder="La Júlia de TikTok" className={input} />
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Codi (lletres i números)
          <input
            required
            value={form.code}
            onChange={set("code")}
            pattern="[A-Za-z0-9]{2,32}"
            title="Només lletres i números, sense espais ni guions"
            className={`${input} font-mono`}
          />
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Mesos de Premium per cada client
          <input type="number" min={0} max={24} value={form.rewardMonths} onChange={set("rewardMonths")} className={input} />
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Correu del seu compte a Picalletra (opcional)
          <input type="email" value={form.email} onChange={set("email")} className={input} />
          <span className="text-xs font-normal text-tinta/70">Hi sumem el Premium que guanyi.</span>
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Contacte (Instagram, telèfon…)
          <input value={form.contact} onChange={set("contact")} className={input} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="pl-btn pl-btn-mel">
          {busy ? "Creant…" : "Dona d'alta"}
        </button>
        {message && <p className="text-sm font-semibold">{message}</p>}
      </div>
    </form>
  );
}

function slug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 32);
}

function InfluencerCard({
  affiliate: a,
  api,
  paddle,
  onChanged,
}: {
  affiliate: Affiliate;
  api: AdminApi;
  paddle: boolean;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [email, setEmail] = useState(a.user_email ?? "");
  const [months, setMonths] = useState(String(a.reward_months));
  const link = `${typeof window === "undefined" ? "" : window.location.origin}/r/${a.code}`;

  async function act(body: Record<string, unknown>, done = "Desat.") {
    setBusy(true);
    setMessage(null);
    try {
      await api("affiliates", { id: a.id, ...body });
      setMessage(done);
      onChanged();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const s = a.stats;
  return (
    <div className={`pl-card space-y-3 p-4 ${a.active ? "" : "opacity-60"}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold">{a.name}</h3>
          <p className="text-xs text-tinta/70">
            Des del {date(a.created_at)}
            {a.contact && ` · ${a.contact}`}
          </p>
        </div>
        {!a.active && <span className="rounded-full bg-tinta px-2 py-0.5 text-xs text-paper">aturat</span>}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-lg border-2 border-tinta bg-white px-2 py-1 font-mono break-all">{link}</span>
        <button
          type="button"
          className="pl-chip"
          onClick={() => navigator.clipboard.writeText(link).then(() => setMessage("Enllaç copiat."))}
        >
          Copia
        </button>
      </div>
      <p className="text-sm">
        Codi de descompte:{" "}
        {a.paddle_discount_id ? (
          <strong className="font-mono">{a.code.toUpperCase()}</strong>
        ) : paddle ? (
          <button type="button" className="pl-chip" disabled={busy} onClick={() => act({ action: "createDiscount" }, "Codi creat.")}>
            Crea el codi a Paddle
          </button>
        ) : (
          "encara no (falta Paddle)"
        )}
      </p>

      <dl className="grid grid-cols-4 gap-2 text-center">
        <Stat label="Registres" value={s?.signups ?? 0} />
        <Stat label="Premium ara" value={s?.premium_now ?? 0} />
        <Stat label="Han pagat" value={s?.first_payments ?? 0} />
        <Stat label="Ingressos" value={eur(s?.revenue_cents ?? 0)} />
      </dl>
      <p className="text-sm">
        Ha guanyat <strong>{(s?.first_payments ?? 0) * a.reward_months} mesos de Premium</strong>
        {a.user_email ? ` (se sumen a ${a.user_email}).` : ". Lliga'l al seu compte perquè se li sumin."}
      </p>

      <details className="text-sm">
        <summary className="cursor-pointer font-semibold">Edita</summary>
        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Correu del seu compte"
              className="min-w-0 flex-1 rounded-lg border-2 border-tinta bg-white px-2 py-1"
            />
            <button type="button" className="pl-chip" disabled={busy} onClick={() => act({ action: "update", email })}>
              Lliga el compte
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span>Mesos per client:</span>
            <input
              type="number"
              min={0}
              max={24}
              value={months}
              onChange={(e) => setMonths(e.target.value)}
              className="w-20 rounded-lg border-2 border-tinta bg-white px-2 py-1"
            />
            <button
              type="button"
              className="pl-chip"
              disabled={busy}
              onClick={() => act({ action: "update", rewardMonths: Number(months) })}
            >
              Desa
            </button>
          </div>
          <button
            type="button"
            className="pl-btn"
            disabled={busy}
            onClick={() => {
              if (a.active && !window.confirm(`Aturar ${a.name}? El seu enllaç i el seu codi deixaran de funcionar.`)) return;
              void act({ action: "update", active: !a.active });
            }}
          >
            {a.active ? "Atura'l" : "Torna'l a activar"}
          </button>
        </div>
      </details>
      {message && <p className="text-sm font-semibold">{message}</p>}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border-2 border-tinta bg-white p-2">
      <dd className="text-lg font-extrabold tabular-nums">{value}</dd>
      <dt className="text-[11px] font-semibold text-tinta/70">{label}</dt>
    </div>
  );
}
