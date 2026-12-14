import { connection } from "next/server";
import { accountsEnabled, getUsage, userFromRequest } from "@/lib/server/accounts";
import { referralDiscountFor } from "@/lib/server/admin";

/** Minuts gastats aquest mes per la persona que ha entrat. */
export async function GET(request: Request) {
  await connection(); // sempre en directe, mai una resposta desada
  if (!accountsEnabled()) return Response.json({ enabled: false });
  const userId = await userFromRequest(request);
  if (!userId) return Response.json({ error: "login" }, { status: 401 });
  const [usage, discountId] = await Promise.all([getUsage(userId), referralDiscountFor(userId)]);
  return Response.json({ enabled: true, usage, discountId }, { headers: { "Cache-Control": "no-store" } });
}
