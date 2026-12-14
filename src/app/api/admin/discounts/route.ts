import { connection } from "next/server";
import { jsonBody, requireAdmin } from "@/lib/server/admin";
import { createDiscount, listDiscounts, PaddleError, paddleServerEnabled, setDiscountStatus } from "@/lib/server/paddle";

function paddleOff() {
  return Response.json({ error: "Paddle encara no està configurat.", paddle: false }, { status: 409 });
}

function failed(err: unknown) {
  console.error(err);
  const message =
    err instanceof PaddleError
      ? err.code === "discount_code_conflict"
        ? "Ja hi ha un descompte amb aquest codi."
        : `Paddle: ${err.message}`
      : err instanceof Error
        ? err.message
        : "Alguna cosa ha fallat.";
  return Response.json({ error: message }, { status: err instanceof PaddleError ? 502 : 400 });
}

/** Codis de descompte de Paddle (actius i arxivats). */
export async function GET(request: Request) {
  await connection();
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  if (!paddleServerEnabled()) return paddleOff();
  try {
    return Response.json({ discounts: await listDiscounts() }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return failed(err);
  }
}

/**
 * Cos: { action: "create", code, description, type, amount, months, usageLimit, expiresAt }
 *   o  { action: "archive" | "activate", id }
 */
export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  if (!paddleServerEnabled()) return paddleOff();
  const body = await jsonBody(request);
  try {
    if (body.action === "archive" || body.action === "activate") {
      const discount = await setDiscountStatus(String(body.id ?? ""), body.action === "archive" ? "archived" : "active");
      return Response.json({ discount });
    }
    if (body.action !== "create") return Response.json({ error: "Acció desconeguda." }, { status: 400 });
    const discount = await createDiscount({
      code: String(body.code ?? ""),
      description: String(body.description ?? ""),
      type: body.type === "flat" ? "flat" : "percentage",
      amount: Number(body.amount),
      months: body.months === null || body.months === "" ? null : Number(body.months),
      usageLimit: body.usageLimit === null || body.usageLimit === "" || body.usageLimit === undefined ? null : Number(body.usageLimit),
      expiresAt: typeof body.expiresAt === "string" && body.expiresAt ? body.expiresAt : null,
    });
    return Response.json({ discount });
  } catch (err) {
    return failed(err);
  }
}
