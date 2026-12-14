import { normalizeAffiliateCode } from "@/lib/server/admin";

/** Enllaç d'influencer: picalletra.cat/r/<codi>. Desa el codi 60 dies i porta a la portada. */
export async function GET(request: Request, ctx: RouteContext<"/r/[code]">) {
  const { code: raw } = await ctx.params;
  const code = normalizeAffiliateCode(decodeURIComponent(raw));
  const headers = new Headers({ Location: new URL("/", request.url).toString(), "Cache-Control": "no-store" });
  if (code) {
    headers.append(
      "Set-Cookie",
      `pl_ref=${code}; Path=/; Max-Age=${60 * 24 * 3600}; SameSite=Lax${request.url.startsWith("https:") ? "; Secure" : ""}`,
    );
  }
  return new Response(null, { status: 307, headers });
}
