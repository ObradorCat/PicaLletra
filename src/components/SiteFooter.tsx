import Link from "next/link";
import { Wordmark } from "@/components/Logo";
import { LEGAL_PAGES } from "@/lib/legal";

/** Peu de pàgina comú, amb els enllaços legals. */
export function SiteFooter() {
  return (
    <footer className="border-t-[3px] border-tinta bg-bitxo text-tinta">
      <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-x-12 gap-y-6 px-5 pb-8 pt-14">
        <Link href="/" aria-label="Picalletra, inici">
          <Wordmark tone="red" className="text-6xl" />
        </Link>
        <p className="m-0 max-w-[24em] text-lg font-semibold leading-normal">El català, lletra a lletra.</p>
      </div>
      <nav aria-label="Informació legal" className="mx-auto max-w-6xl px-5 pb-10">
        <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-2 border-t-2 border-tinta p-0 pt-5 text-[15px] font-semibold">
          {LEGAL_PAGES.map((p) => (
            <li key={p.href}>
              <Link href={p.href} className="hover:underline">
                {p.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
