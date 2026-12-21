import { connection } from "next/server";
import { adminClient } from "@/lib/server/accounts";
import { jsonBody, requireAdmin, UUID_RE } from "@/lib/server/admin";

const PAGE = 50;

/** Llista d'usuaris (amb cerca per correu i pàgines). */
export async function GET(request: Request) {
  await connection();
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const url = new URL(request.url);
  const search = (url.searchParams.get("q") ?? "").trim().slice(0, 200);
  const page = Math.max(0, Math.floor(Number(url.searchParams.get("page")) || 0));
  const { data, error } = await adminClient().rpc("admin_users", {
    p_search: search || null,
    p_limit: PAGE,
    p_offset: page * PAGE,
  });
  if (error) {
    console.error(error);
    return Response.json({ error: "No s'han pogut llegir els usuaris." }, { status: 500 });
  }
  const rows = (data ?? []) as { total_count: number }[];
  return Response.json(
    { users: rows, total: rows[0]?.total_count ?? 0, pageSize: PAGE },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * Canvis a un usuari. Cos: { id, action, ... }
 *   block { reason }        bloca el compte (no pot transcriure)
 *   unblock
 *   minutes { minutes }     límit de minuts al mes propi (null = el del pla)
 *   resetMonth              posa a zero els minuts gastats aquest mes
 *   giftPremium { months }  suma mesos de Premium regalat
 *   removeGift              treu el Premium regalat (no toca el de pagament)
 *   note { note }           nota interna
 */
export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const body = await jsonBody(request);
  const id = typeof body.id === "string" && UUID_RE.test(body.id) ? body.id : null;
  if (!id) return Response.json({ error: "Falta l'usuari." }, { status: 400 });
  const db = adminClient();

  let result;
  switch (body.action) {
    case "block":
      result = await db
        .from("profiles")
        .update({ blocked: true, blocked_reason: typeof body.reason === "string" ? body.reason.slice(0, 300) : null })
        .eq("id", id);
      break;
    case "unblock":
      result = await db.from("profiles").update({ blocked: false, blocked_reason: null }).eq("id", id);
      break;
    case "minutes": {
      const m = body.minutes;
      if (m !== null && !(typeof m === "number" && Number.isInteger(m) && m >= 0 && m <= 100_000)) {
        return Response.json({ error: "Els minuts han de ser un número sencer." }, { status: 400 });
      }
      result = await db.from("profiles").update({ minutes_limit: m }).eq("id", id);
      break;
    }
    case "resetMonth": {
      const month = await db.rpc("current_usage_month");
      if (month.error) throw month.error;
      result = await db.from("usage_months").update({ seconds_used: 0 }).eq("user_id", id).eq("month", month.data);
      break;
    }
    case "giftPremium": {
      const months = body.months;
      if (!(typeof months === "number" && Number.isInteger(months) && months >= 1 && months <= 24)) {
        return Response.json({ error: "Tria entre 1 i 24 mesos." }, { status: 400 });
      }
      result = await db.rpc("add_premium_months", { p_user: id, p_months: months });
      break;
    }
    case "removeGift":
      result = await db.from("profiles").update({ premium_until: null }).eq("id", id);
      break;
    case "note":
      result = await db
        .from("profiles")
        .update({ admin_note: typeof body.note === "string" && body.note.trim() ? body.note.slice(0, 1000) : null })
        .eq("id", id);
      break;
    default:
      return Response.json({ error: "Acció desconeguda." }, { status: 400 });
  }
  if (result.error) {
    console.error(result.error);
    return Response.json({ error: "No s'ha pogut desar." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
