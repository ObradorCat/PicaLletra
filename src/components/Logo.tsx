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
      <rect width="100" height="100" rx="22" fill="#FF3B1F" />
      <g transform="translate(11 11) scale(.78)">
        <path d="M14 20h17v46h13v14H14z" fill="#000" />
        <path d="M48 20h17v46h13v14H48z" fill="#000" />
        <rect className="pl-cursor" x="80" y="14" width="8" height="72" fill="#FFC22E" />
      </g>
    </svg>
  );
}

/** El nom escrit, amb les «ll» destacades. */
export function Wordmark({ tone = "dark", className = "" }: { tone?: Tone; className?: string }) {
  const ink = tone === "dark" ? "text-white" : "text-tinta";
  const ll = tone === "red" ? "text-mel" : "text-bitxo";
  return (
    <span className={`font-sans font-bold tracking-[-0.035em] ${ink} ${className}`}>
      pica<span className={ll}>ll</span>etra
    </span>
  );
}

/** Logotip complet (icona + nom), que porta a l'inici. */
export function Logo({ size = "md", tone = "dark" }: { size?: "md" | "lg"; tone?: Tone }) {
  const lg = size === "lg";
  return (
    <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Picalletra, inici">
      <LogoIcon size={lg ? 44 : 32} className={tone === "red" ? "rounded-[10px] ring-2 ring-tinta" : ""} />
      <Wordmark tone={tone} className={lg ? "text-4xl" : "text-2xl"} />
    </Link>
  );
}
