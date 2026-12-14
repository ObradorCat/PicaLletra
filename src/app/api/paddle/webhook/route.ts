import { accountsEnabled, applySubscription } from "@/lib/server/accounts";
import { recordPayment } from "@/lib/server/admin";
import {
  paddleServerEnabled,
  parseSubscriptionEvent,
  parseTransactionEvent,
  verifyPaddleSignature,
} from "@/lib/server/paddle";

/**
 * Avisos de Paddle (webhook). A Paddle: Developer tools → Notifications → destinació
 * https://<domini>/api/paddle/webhook amb els esdeveniments subscription.* i transaction.completed.
 */
export async function POST(request: Request) {
  if (!paddleServerEnabled() || !accountsEnabled()) {
    return Response.json({ error: "Premium desactivat" }, { status: 404 });
  }
  const raw = await request.text();
  if (!verifyPaddleSignature(raw, request.headers.get("paddle-signature"), process.env.PADDLE_WEBHOOK_SECRET!)) {
    return Response.json({ error: "Signatura no vàlida" }, { status: 401 });
  }

  let event: unknown;
  try {
    event = JSON.parse(raw);
  } catch {
    return Response.json({ error: "JSON no vàlid" }, { status: 400 });
  }

  // Pagament fet: el desem per a les estadístiques i el premi dels influencers.
  const payment = parseTransactionEvent(event);
  if (payment) {
    await recordPayment(payment);
    return Response.json({ ok: true });
  }

  const update = parseSubscriptionEvent(event);
  if (!update) return Response.json({ ok: true, ignored: true }); // altres avisos: no ens calen

  const found = await applySubscription(update);
  if (!found) {
    // No hauria de passar: avisem als registres però responem 200 perquè Paddle no ho reintenti sempre.
    console.error("Paddle: subscripció sense perfil", update.subscriptionId, update.customerId);
  }
  return Response.json({ ok: true });
}
