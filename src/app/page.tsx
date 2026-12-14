import Link from "next/link";
import { Logo } from "@/components/Logo";

const FEATURES = [
  {
    title: "Català de debò",
    text: "Transcripció automàtica pensada per al català, amb els teus noms propis i les teves expressions.",
  },
  {
    title: "Tot editable",
    text: "Corregeix paraules, mou temps, divideix i uneix subtítols. Sense lluitar amb l'eina.",
  },
  {
    title: "Amb estil",
    text: "Paraula a paraula, colors, fonts i posició. Els subtítols que es veuen a TikTok i Reels.",
  },
  {
    title: "Sense marca d'aigua",
    text: "Fins i tot a la versió gratuïta. El vídeo és teu i es prepara al teu dispositiu.",
  },
];

export default function Home() {
  return (
    <main className="flex-1">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <Link
          href="/editor"
          className="rounded-full bg-llima px-5 py-2.5 text-sm font-bold text-nit hover:brightness-110"
        >
          Obre l&apos;editor
        </Link>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:pt-20">
        <p className="mb-5 inline-block rounded-full border border-linia px-3 py-1 text-xs font-medium text-boira">
          Versió de proves · gratis
        </p>
        <h1 className="font-display text-4xl font-extrabold leading-[1.05] sm:text-7xl">
          Subtítols en català
          <br />
          <span className="text-llima">que piquen</span> l&apos;ull.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-boira">
          Puja el vídeo, Picalletra l&apos;escolta i t&apos;escriu els subtítols. Els retoques, els vesteixes i
          a publicar. Sense marca d&apos;aigua.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-4">
          <Link
            href="/editor"
            className="rounded-full bg-llima px-7 py-4 font-display text-base font-bold text-nit hover:brightness-110"
          >
            Posa subtítols a un vídeo
          </Link>
          <span className="text-sm text-boira">Gratis i sense registre, de moment</span>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-24 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-2xl border border-linia bg-nit-2 p-6">
            <h2 className="font-display text-lg font-semibold text-white">{f.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-boira">{f.text}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-linia py-8 text-center text-xs text-boira">
        Picalletra · fet a Catalunya, per a qui crea en català
      </footer>
    </main>
  );
}
