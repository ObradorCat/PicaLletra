import Link from "next/link";

/** Logotip provisional: el definitiu es farà més endavant. */
export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <Link
      href="/"
      className={`font-display font-extrabold tracking-tight ${size === "lg" ? "text-3xl" : "text-xl"}`}
      aria-label="Picalletra, inici"
    >
      pica<span className="text-llima">lletra</span>
      <span className="text-lila">.</span>
    </Link>
  );
}
