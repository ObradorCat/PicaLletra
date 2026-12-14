import { connection } from "next/server";
import { requireAdmin } from "@/lib/server/admin";

/** Diu si la persona que ha entrat és administradora (per ensenyar l'enllaç al panell). */
export async function GET(request: Request) {
  await connection();
  const auth = await requireAdmin(request);
  return Response.json({ admin: !(auth instanceof Response) }, { headers: { "Cache-Control": "no-store" } });
}
