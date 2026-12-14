import Link from "next/link";

type Tone = "dark" | "light" | "red";

/** La icona: LL negra amb el cursor groc sobre vermell. */
export function LogoIcon({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={className}
      style={{ flex: "none" }}
    >
      <rect width="100" height="100" rx="22" fill="#FF4A1C" />
      <g transform="translate(11 11) scale(.78)">
        <path d="M14 20h17v46h13v14H14z" fill="#1B1410" />
        <path d="M48 20h17v46h13v14H48z" fill="#1B1410" />
        <rect className="pl-cursor" x="80" y="14" width="8" height="72" fill="#FFC531" />
      </g>
    </svg>
  );
}

/** El nom escrit, amb les «ll» destacades. */
export function Wordmark({ tone = "dark", className = "" }: { tone?: Tone; className?: string }) {
  const ink = tone === "dark" ? "text-paper" : "text-tinta";
  const ll = tone === "red" ? "text-mel" : "text-bitxo";
  return (
    <span className={`font-sans font-bold tracking-[-0.035em] ${ink} ${className}`}>
      pica<span className={ll}>ll</span>etra
    </span>
  );
}

/** Logotip complet (icona + nom) dins d'una pastilla crema, que porta a l'inici. */
export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const lg = size === "lg";
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 rounded-full border-[3px] border-tinta bg-paper py-1.5 pl-1.5 pr-4 shadow-[3px_3px_0_#1B1410]"
      aria-label="Picalletra, inici"
    >
      <LogoIcon size={lg ? 40 : 30} />
      <Wordmark tone="light" className={lg ? "text-3xl" : "text-[22px] leading-none"} />
    </Link>
  );
}
