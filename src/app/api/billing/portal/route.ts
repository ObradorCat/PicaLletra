import { accountsEnabled, billingOf, userFromRequest } from "@/lib/server/accounts";
import { paddleServerEnabled, portalUrl } from "@/lib/server/paddle";

/** Dona un enllaç al portal de Paddle de la persona que ha entrat. */
export async function POST(request: Request) {
  if (!paddleServerEnabled() || !accountsEnabled()) {
    return Response.json({ error: "Premium desactivat" }, { status: 404 });
  }
  const userId = await userFromRequest(request);
  if (!userId) return Response.json({ error: "login" }, { status: 401 });

  const billing = await billingOf(userId);
  if (!billing.customerId) return Response.json({ error: "Encara no tens cap subscripció." }, { status: 404 });
  try {
    const url = await portalUrl(billing.customerId, billing.subscriptionId);
    return Response.json({ url }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Ara mateix no podem obrir el portal. Torna-ho a provar." }, { status: 502 });
  }
}
