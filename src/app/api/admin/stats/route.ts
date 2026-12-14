import { connection } from "next/server";
import { adminClient } from "@/lib/server/accounts";
import { requireAdmin } from "@/lib/server/admin";

/** Xifres generals del panell. */
export async function GET(request: Request) {
  await connection();
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const { data, error } = await adminClient().rpc("admin_stats");
  if (error) {
    console.error(error);
    return Response.json({ error: "No s'han pogut llegir les xifres." }, { status: 500 });
  }
  return Response.json({ stats: data }, { headers: { "Cache-Control": "no-store" } });
}
