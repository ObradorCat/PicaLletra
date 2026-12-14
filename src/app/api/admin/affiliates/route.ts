import { connection } from "next/server";
import { adminClient } from "@/lib/server/accounts";
import { jsonBody, normalizeAffiliateCode, requireAdmin, UUID_RE } from "@/lib/server/admin";
import { INFLUENCER_DISCOUNT, INFLUENCER_REWARD_MONTHS } from "@/lib/server/affiliates-config";
import { createDiscount, PaddleError, paddleServerEnabled, setDiscountStatus } from "@/lib/server/paddle";

/** Busca el compte de Picalletra d'un correu (exacte). */
async function userIdByEmail(email: string): Promise<string | null> {
  const { data, error } = await adminClient().rpc("admin_users", { p_search: email, p_limit: 20, p_offset: 0 });
  if (error) throw error;
  const match = (data as { id: string; email: string }[]).find((u) => u.email?.toLowerCase() === email.toLowerCase());
  return match?.id ?? null;
}

async function followerDiscount(name: string, code: string): Promise<string> {
  const discount = await createDiscount({
    code: code.toUpperCase(),
    description: `Influencer: ${name}`,
    type: "percentage",
    amount: INFLUENCER_DISCOUNT.percent,
    months: INFLUENCER_DISCOUNT.months,
    usageLimit: null,
    expiresAt: null,
    customData: { affiliate_code: code },
  });
  return discount.id;
}

function str(v: unknown, max: number): string | null {
  return typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;
}

/** Influencers amb les seves xifres. */
export async function GET(request: Request) {
  await connection();
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const db = adminClient();
  const [affiliates, stats] = await Promise.all([
    db.from("affiliates").select("*").order("created_at", { ascending: false }),
    db.rpc("admin_affiliate_stats"),
  ]);
  if (affiliates.error || stats.error) {
    console.error(affiliates.error ?? stats.error);
    return Response.json({ error: "No s'han pogut llegir els influencers." }, { status: 500 });
  }
  // Correu del compte de cada influencer.
  const emails = new Map<string, string>();
  await Promise.all(
    affiliates.data
      .filter((a) => a.user_id)
      .map(async (a) => {
        const { data } = await db.auth.admin.getUserById(a.user_id);
        if (data.user?.email) emails.set(a.user_id, data.user.email);
      }),
  );
  const byId = new Map((stats.data as { affiliate_id: string }[]).map((s) => [s.affiliate_id, s]));
  return Response.json(
    {
      affiliates: affiliates.data.map((a) => ({
        ...a,
        user_email: a.user_id ? (emails.get(a.user_id) ?? null) : null,
        stats: byId.get(a.id) ?? null,
      })),
      paddle: paddleServerEnabled(),
      defaults: { discount: INFLUENCER_DISCOUNT, rewardMonths: INFLUENCER_REWARD_MONTHS },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * Cos: { action: "create", name, code, contact, email, notes, rewardMonths, withDiscount }
 *   o  { action: "update", id, active?, rewardMonths?, email?, contact?, notes? }
 *   o  { action: "createDiscount", id }   crea el descompte de Paddle si encara no en té
 */
export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const body = await jsonBody(request);
  const db = adminClient();

  try {
    if (body.action === "create") {
      const name = str(body.name, 120);
      const code = normalizeAffiliateCode(body.code);
      if (!name) return Response.json({ error: "Falta el nom." }, { status: 400 });
      if (!code) return Response.json({ error: "El codi només pot tenir lletres i números (2-32)." }, { status: 400 });
      const rewardMonths = body.rewardMonths === undefined ? INFLUENCER_REWARD_MONTHS : Number(body.rewardMonths);
      if (!(Number.isInteger(rewardMonths) && rewardMonths >= 0 && rewardMonths <= 24)) {
        return Response.json({ error: "Els mesos de premi han de ser entre 0 i 24." }, { status: 400 });
      }
      const email = str(body.email, 200);
      const userId = email ? await userIdByEmail(email) : null;
      if (email && !userId) {
        return Response.json({ error: "Aquest correu no té cap compte a Picalletra. Que entri primer." }, { status: 400 });
      }
      const { data: exists } = await db.from("affiliates").select("id").eq("code", code).maybeSingle();
      if (exists) return Response.json({ error: "Aquest codi ja existeix." }, { status: 400 });

      const discountId = body.withDiscount !== false && paddleServerEnabled() ? await followerDiscount(name, code) : null;
      const { data, error } = await db
        .from("affiliates")
        .insert({
          name,
          code,
          contact: str(body.contact, 200),
          notes: str(body.notes, 1000),
          user_id: userId,
          reward_months: rewardMonths,
          paddle_discount_id: discountId,
        })
        .select("*")
        .single();
      if (error) {
        if (discountId) await setDiscountStatus(discountId, "archived").catch(() => {});
        throw error;
      }
      return Response.json({ affiliate: data });
    }

    const id = typeof body.id === "string" && UUID_RE.test(body.id) ? body.id : null;
    if (!id) return Response.json({ error: "Falta l'influencer." }, { status: 400 });
    const { data: current } = await db.from("affiliates").select("*").eq("id", id).maybeSingle();
    if (!current) return Response.json({ error: "No existeix." }, { status: 404 });

    if (body.action === "createDiscount") {
      if (!paddleServerEnabled()) return Response.json({ error: "Paddle encara no està configurat." }, { status: 409 });
      if (current.paddle_discount_id) return Response.json({ error: "Ja té descompte." }, { status: 400 });
      const discountId = await followerDiscount(current.name, current.code);
      await db.from("affiliates").update({ paddle_discount_id: discountId }).eq("id", id);
      return Response.json({ ok: true });
    }

    if (body.action !== "update") return Response.json({ error: "Acció desconeguda." }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (typeof body.active === "boolean") patch.active = body.active;
    if (body.rewardMonths !== undefined) {
      const m = Number(body.rewardMonths);
      if (!(Number.isInteger(m) && m >= 0 && m <= 24)) {
        return Response.json({ error: "Els mesos de premi han de ser entre 0 i 24." }, { status: 400 });
      }
      patch.reward_months = m;
    }
    if (body.contact !== undefined) patch.contact = str(body.contact, 200);
    if (body.notes !== undefined) patch.notes = str(body.notes, 1000);
    if (body.email !== undefined) {
      const email = str(body.email, 200);
      const userId = email ? await userIdByEmail(email) : null;
      if (email && !userId) {
        return Response.json({ error: "Aquest correu no té cap compte a Picalletra." }, { status: 400 });
      }
      patch.user_id = userId;
    }
    const { error } = await db.from("affiliates").update(patch).eq("id", id);
    if (error) throw error;
    // Si el desactivem, el seu codi de descompte deixa de funcionar (i torna si el reactivem).
    if (typeof body.active === "boolean" && current.paddle_discount_id && paddleServerEnabled()) {
      await setDiscountStatus(current.paddle_discount_id, body.active ? "active" : "archived");
    }
    return Response.json({ ok: true });
  } catch (err) {
    console.error(err);
    const message =
      err instanceof PaddleError
        ? err.code === "discount_code_conflict"
          ? "A Paddle ja hi ha un descompte amb aquest codi."
          : `Paddle: ${err.message}`
        : "No s'ha pogut desar.";
    return Response.json({ error: message }, { status: 500 });
  }
}
