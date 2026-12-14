"use client";

import { useCallback, useEffect, useState } from "react";
import { date, mins, type AdminApi } from "./api";

interface AdminUser {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  plan: "free" | "premium";
  premium_until: string | null;
  subscription_status: string | null;
  minutes_limit: number | null;
  blocked: boolean;
  blocked_reason: string | null;
  admin_note: string | null;
  seconds_this_month: number;
  affiliate_code: string | null;
}

export function Users({ api }: { api: AdminApi }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ users: AdminUser[]; total: number; pageSize: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(() => {
    const params = new URLSearchParams({ q: search, page: String(page) });
    api<{ users: AdminUser[]; total: number; pageSize: number }>(`users?${params}`)
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [api, search, page]);

  useEffect(load, [load]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-4">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(0);
          setSearch(query.trim());
        }}
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Busca per correu"
          aria-label="Busca per correu"
          className="min-h-11 flex-1 rounded-full border-[3px] border-tinta bg-paper px-4"
        />
        <button type="submit" className="pl-btn pl-btn-mel">
          Busca
        </button>
      </form>

      {error && <p className="pl-card p-4 font-semibold">{error}</p>}
      {!data && !error && <p className="pl-card p-4">Carregant usuaris…</p>}

      {data && (
        <div className="pl-card overflow-x-auto p-2">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-tinta/70">
                <th className="p-2">Correu</th>
                <th className="p-2">Pla</th>
                <th className="p-2 text-right">Minuts aquest mes</th>
                <th className="p-2">Registre</th>
                <th className="p-2">Influencer</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {data.users.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-tinta/70">
                    Cap usuari.
                  </td>
                </tr>
              )}
              {data.users.map((u) => (
                <UserRow
                  key={u.id}
                  user={u}
                  api={api}
                  open={open === u.id}
                  onToggle={() => setOpen(open === u.id ? null : u.id)}
                  onChanged={load}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button type="button" className="pl-btn" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Anterior
          </button>
          <span className="text-sm font-semibold">
            Pàgina {page + 1} de {pages}
          </span>
          <button type="button" className="pl-btn" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
            Següent
          </button>
        </div>
      )}
    </div>
  );
}

function planLabel(u: AdminUser): string {
  if (u.plan === "premium") return "Premium (paga)";
  if (u.premium_until && Date.parse(u.premium_until) > Date.now()) return `Premium regalat fins ${date(u.premium_until)}`;
  return "Gratis";
}

function UserRow({
  user: u,
  api,
  open,
  onToggle,
  onChanged,
}: {
  user: AdminUser;
  api: AdminApi;
  open: boolean;
  onToggle: () => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [limit, setLimit] = useState(u.minutes_limit === null ? "" : String(u.minutes_limit));
  const [months, setMonths] = useState("1");
  const [note, setNote] = useState(u.admin_note ?? "");

  async function act(action: string, extra: Record<string, unknown> = {}, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setMessage(null);
    try {
      await api("users", { id: u.id, action, ...extra });
      setMessage("Desat.");
      onChanged();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <tr className={`border-t border-tinta/20 ${u.blocked ? "bg-bitxo/10" : ""}`}>
        <td className="p-2 font-semibold break-all">
          {u.email}
          {u.blocked && <span className="ml-2 rounded-full bg-tinta px-2 py-0.5 text-xs text-paper">blocat</span>}
        </td>
        <td className="p-2">{planLabel(u)}</td>
        <td className="p-2 text-right tabular-nums">
          {mins(u.seconds_this_month)}
          {u.minutes_limit !== null && <span className="text-tinta/60"> / {u.minutes_limit} propi</span>}
        </td>
        <td className="p-2">{date(u.created_at)}</td>
        <td className="p-2">{u.affiliate_code ?? "—"}</td>
        <td className="p-2 text-right">
          <button type="button" className="pl-chip" aria-expanded={open} onClick={onToggle}>
            {open ? "Tanca" : "Gestiona"}
          </button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={6} className="p-3">
            <div className="grid gap-4 rounded-2xl border-2 border-tinta bg-white p-4 md:grid-cols-2">
              <div className="space-y-1 text-sm">
                <p>
                  <strong>Darrera entrada:</strong> {date(u.last_sign_in_at)}
                </p>
                <p>
                  <strong>Subscripció Paddle:</strong> {u.subscription_status ?? "cap"}
                </p>
                {u.blocked_reason && (
                  <p>
                    <strong>Motiu del bloqueig:</strong> {u.blocked_reason}
                  </p>
                )}
                <p className="text-xs text-tinta/60 break-all">id: {u.id}</p>
              </div>

              <div className="space-y-3 text-sm">
                <Field label="Minuts al mes propis (buit = els del pla)">
                  <input
                    type="number"
                    min={0}
                    value={limit}
                    onChange={(e) => setLimit(e.target.value)}
                    className="w-28 rounded-lg border-2 border-tinta px-2 py-1"
                  />
                  <button
                    type="button"
                    className="pl-chip"
                    disabled={busy}
                    onClick={() => act("minutes", { minutes: limit === "" ? null : Number(limit) })}
                  >
                    Desa
                  </button>
                  <button
                    type="button"
                    className="pl-chip"
                    disabled={busy}
                    onClick={() => act("resetMonth", {}, `Posar a zero els minuts d'aquest mes de ${u.email}?`)}
                  >
                    Torna-li els minuts del mes
                  </button>
                </Field>

                <Field label="Regala Premium">
                  <select
                    value={months}
                    onChange={(e) => setMonths(e.target.value)}
                    className="rounded-lg border-2 border-tinta px-2 py-1"
                  >
                    {[1, 2, 3, 6, 12].map((m) => (
                      <option key={m} value={m}>
                        {m} {m === 1 ? "mes" : "mesos"}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="pl-chip"
                    disabled={busy}
                    onClick={() => act("giftPremium", { months: Number(months) })}
                  >
                    Regala
                  </button>
                  {u.premium_until && (
                    <button
                      type="button"
                      className="pl-chip"
                      disabled={busy}
                      onClick={() => act("removeGift", {}, "Treure el Premium regalat?")}
                    >
                      Treu el regal
                    </button>
                  )}
                </Field>

                <Field label="Nota interna">
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border-2 border-tinta px-2 py-1"
                  />
                  <button type="button" className="pl-chip" disabled={busy} onClick={() => act("note", { note })}>
                    Desa
                  </button>
                </Field>

                <div>
                  {u.blocked ? (
                    <button type="button" className="pl-btn" disabled={busy} onClick={() => act("unblock")}>
                      Desbloca
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="pl-btn pl-btn-tinta"
                      disabled={busy}
                      onClick={() => {
                        const reason = window.prompt(`Per què bloques ${u.email}? (només ho veus tu)`);
                        if (reason !== null) void act("block", { reason });
                      }}
                    >
                      Bloca el compte
                    </button>
                  )}
                </div>
                {message && <p className="font-semibold">{message}</p>}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 font-semibold">{label}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
