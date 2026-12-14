import Link from "next/link";
import { Auca } from "@/components/Auca";
import { Logo, Wordmark } from "@/components/Logo";

/** Els quatre estils de subtítol de l'editor, en petit. */
const STYLES = [
  { name: "Mel", text: "La paraula que dius es torna groga.", scene: ["#3A2A22", "#8A6A55", "#6E5242"] },
  { name: "Auca", text: "Franja de paper sota el vídeo.", scene: ["#24343A", "#5D7C86", "#43606A"] },
  { name: "Rètol", text: "Un cartellet per als primers segons.", scene: ["#41321F", "#9B7F52", "#7A6240"] },
  { name: "Net", text: "Discret, per a vídeos llargs.", scene: ["#2C2C2C", "#777777", "#555555"] },
] as const;

function Scene({ colors, children }: { colors: readonly [string, string, string]; children: React.ReactNode }) {
  const [bg, head, body] = colors;
  return (
    <div className="relative aspect-[9/16] overflow-hidden rounded-[30px] border-4 border-paper" style={{ background: bg }}>
      <div className="absolute left-1/2 top-[18%] aspect-square w-[44%] -translate-x-1/2 rounded-full" style={{ background: head }} />
      <div className="absolute left-1/2 top-[42%] h-[70%] w-[84%] -translate-x-1/2 rounded-t-[110px]" style={{ background: body }} />
      {children}
    </div>
  );
}

const outline = { WebkitTextStroke: "5px #000", paintOrder: "stroke fill" } as const;

function Caption({ name }: { name: (typeof STYLES)[number]["name"] }) {
  switch (name) {
    case "Mel":
      return (
        <p className="font-display absolute inset-x-2.5 bottom-[18%] m-0 text-center text-[28px] leading-tight text-white" style={outline}>
          <span className="pl-kara">això</span> <span className="pl-kara [animation-delay:1s]">sí</span>{" "}
          <span className="pl-kara [animation-delay:2s]">que</span> <span className="pl-kara [animation-delay:3s]">pica</span>
        </p>
      );
    case "Auca":
      return (
        <p className="font-display absolute inset-x-0 bottom-0 m-0 border-t-4 border-tinta bg-paper px-2.5 pb-4 pt-3 text-center text-base leading-tight text-tinta">
          Puja el vídeo a Picalletra,
          <br />i en un minut té cada lletra.
        </p>
      );
    case "Rètol":
      return (
        <p className="absolute inset-x-2.5 bottom-[18%] m-0 text-center">
          <span className="font-display inline-block -rotate-3 rounded-xl border-4 border-tinta bg-bitxo px-3.5 py-1 text-2xl leading-tight text-tinta">
            escolta això!
          </span>
        </p>
      );
    default:
      return (
        <p className="absolute inset-x-3.5 bottom-[14%] m-0 text-center text-[17px] font-semibold leading-snug text-white [text-shadow:0_2px_0_#000,0_0_8px_#000]">
          Avui us explico com faig el pa de pagès.
        </p>
      );
  }
}

export default function Home() {
  return (
    <main className="flex-1 bg-paper text-tinta">
      <div className="border-b-4 border-tinta bg-bitxo">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-5">
          <Logo tone="red" />
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[17px] font-semibold">
            <a href="#com" className="hover:underline">
              Com funciona
            </a>
            <a href="#estils" className="hover:underline">
              Estils
            </a>
            <Link href="/editor" className="rounded-2xl bg-tinta px-5 py-3 text-paper hover:bg-tinta-3">
              Obre l&apos;editor
            </Link>
          </div>
        </nav>

        <header className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-8 md:grid-cols-[1.2fr_1fr]">
          <div className="flex min-w-0 flex-col gap-7">
            <h1 className="font-display m-0 text-[clamp(46px,6.4vw,88px)] leading-none">
              Subtítols en català per als teus vídeos, en un minut.
            </h1>
            <p className="m-0 max-w-[34em] text-[clamp(18px,1.6vw,21px)] font-medium leading-normal">
              Puja el vídeo, toca la paraula que no ha entès bé i exporta&apos;l per a TikTok, Reels o YouTube. Sense
              marca d&apos;aigua.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/editor" className="rounded-2xl bg-tinta px-7 py-5 text-lg font-bold text-paper hover:bg-tinta-3">
                Puja un vídeo
              </Link>
              <span className="text-[17px] font-semibold">Gratis i sense registre mentre estem de proves.</span>
            </div>
          </div>
          <div className="flex justify-center">
            <div className="w-[min(100%,320px)] rotate-3">
              <div className="relative aspect-[9/16] overflow-hidden rounded-[40px] border-[5px] border-tinta bg-[#3A2A22]">
                <div className="absolute left-1/2 top-[16%] aspect-square w-[38%] -translate-x-1/2 rounded-full bg-[#8A6A55]" />
                <div className="absolute left-1/2 top-[38%] h-[70%] w-[76%] -translate-x-1/2 rounded-t-[120px] bg-[#6E5242]" />
                <p className="font-display absolute inset-x-3 bottom-[18%] m-0 text-center text-[34px] leading-tight text-white" style={{ WebkitTextStroke: "6px #000", paintOrder: "stroke fill" }}>
                  <span className="pl-kara">bon</span> <span className="pl-kara [animation-delay:1s]">dia,</span>{" "}
                  <span className="pl-kara [animation-delay:2s]">bona</span> <span className="pl-kara [animation-delay:3s]">gent!</span>
                </p>
              </div>
            </div>
          </div>
        </header>
      </div>

      <section id="com" className="mx-auto max-w-6xl px-5 py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
          <h2 className="font-display m-0 text-[clamp(38px,4.4vw,58px)] leading-tight">L&apos;auca d&apos;en Pere</h2>
          <p className="m-0 max-w-[30em] text-lg leading-normal">
            Com funciona Picalletra, en sis vinyetes i amb rodolí, com les auques de tota la vida.
          </p>
        </div>
        <Auca />
      </section>

      <section id="estils" className="border-t-4 border-tinta bg-tinta text-paper">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-24">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
            <h2 className="font-display m-0 text-[clamp(38px,4.4vw,58px)] leading-tight">Quatre estils per començar</h2>
            <p className="m-0 max-w-[30em] text-lg leading-normal text-boira">
              Canvia la lletra, el color i la mida de cadascun. L&apos;últim que fas servir es guarda per al proper vídeo.
            </p>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-7">
            {STYLES.map((s) => (
              <div key={s.name} className="flex flex-col gap-3">
                <Scene colors={s.scene}>
                  <Caption name={s.name} />
                </Scene>
                <b className="text-lg">{s.name}</b>
                <span className="text-base leading-normal text-boira">{s.text}</span>
              </div>
            ))}
          </div>
          <Link href="/editor" className="self-start rounded-2xl bg-mel px-7 py-5 text-lg font-bold text-tinta hover:brightness-105">
            Prova-ho amb un vídeo teu
          </Link>
        </div>
      </section>

      <footer className="border-t-4 border-tinta bg-bitxo">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-x-12 gap-y-6 px-5 py-14">
          <Wordmark tone="red" className="text-6xl" />
          <p className="m-0 max-w-[24em] text-lg font-semibold leading-normal">Fet en català, per a qui crea en català.</p>
        </div>
      </footer>
    </main>
  );
}
