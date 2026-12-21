import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { SiteFooter } from "@/components/SiteFooter";
import { LEGAL } from "@/lib/legal";

/** Pàgina de text legal amb la marca de Picalletra. */
export function LegalPage({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <main className="flex-1 bg-paper text-tinta">
      <div className="border-b-[3px] border-tinta bg-bitxo">
        <nav className="mx-auto flex max-w-3xl items-center justify-between gap-6 px-5 py-5">
          <Logo />
          <Link href="/" className="text-[17px] font-semibold hover:underline">
            Torna a l&apos;inici
          </Link>
        </nav>
      </div>
      <article className="pl-legal mx-auto max-w-3xl px-5 py-16">
        <h1 className="font-display m-0 text-[clamp(38px,5vw,58px)] leading-tight">{title}</h1>
        <p className="mt-3 text-[15px] font-semibold opacity-70">Última actualització: {LEGAL.actualitzat}</p>
        {intro ? <div className="mt-6 text-lg leading-relaxed">{intro}</div> : null}
        {children}
      </article>
      <SiteFooter />
    </main>
  );
}

/** Mostra la dada si existeix; si no, un requadre groc que diu què falta. */
export function Dada({ valor, falta }: { valor: string | null; falta: string }) {
  if (valor) return <>{valor}</>;
  return (
    <mark className="rounded-md border-2 border-tinta bg-mel px-1.5 py-0.5 font-semibold text-tinta">
      Pendent: {falta}
    </mark>
  );
}

/** Correu de contacte, enllaçat si ja hi és. */
export function Correu() {
  if (!LEGAL.correu) return <Dada valor={null} falta="correu de contacte" />;
  return (
    <a href={`mailto:${LEGAL.correu}`} className="font-semibold underline">
      {LEGAL.correu}
    </a>
  );
}
