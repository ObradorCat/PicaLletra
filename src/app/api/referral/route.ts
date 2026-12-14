import { accountsEnabled, userFromRequest } from "@/lib/server/accounts";
import { attachReferral, normalizeAffiliateCode } from "@/lib/server/admin";

/**
 * Si la persona va arribar per l'enllaç d'un influencer (galeta pl_ref), lliga el seu compte
 * a l'influencer. Es crida sol en entrar. Sempre esborra la galeta.
 */
export async function POST(request: Request) {
  const clear = { "Set-Cookie": "pl_ref=; Path=/; Max-Age=0; SameSite=Lax" };
  if (!accountsEnabled()) return Response.json({ ok: false }, { headers: clear });
  const userId = await userFromRequest(request);
  if (!userId) return Response.json({ error: "login" }, { status: 401 });
  const cookie = request.headers.get("cookie") ?? "";
  const code = normalizeAffiliateCode(cookie.match(/(?:^|;\s*)pl_ref=([^;]*)/)?.[1] ?? "");
  const attached = code ? await attachReferral(userId, code) : false;
  return Response.json({ ok: attached }, { headers: clear });
}
