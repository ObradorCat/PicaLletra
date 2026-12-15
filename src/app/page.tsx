import Link from "next/link";
import { NavAccount } from "@/components/NavAccount";
import { ComFunciona } from "@/components/ComFunciona";
import { Logo, Wordmark } from "@/components/Logo";
import { StylePicker } from "@/components/StylePicker";
import { HeroPhone } from "@/components/motion/HeroPhone";
import { Reveal } from "@/components/motion/Reveal";

const ADVANTAGES = [
  {
    title: "Català de veritat",
    text: "Pensat per entendre com parlem: noms de pobles, expressions i paraules que no surten al diccionari. I si s'equivoca, ho arregles en un moment.",
  },
  {
    title: "Subtítols amb personalitat",
    text: "Res de lletres avorrides i plantilles de fa quinze anys. Tria un estil animat i fes-lo teu.",
  },
  {
    title: "Tu tens l'última paraula",
    text: "Corregeix cada paraula, ajusta els temps i retoca els subtítols al teu gust.",
  },
  {
    title: "Ni una marca d'aigua",
    text: "El vídeo és teu. No cal que porti publicitat de ningú.",
  },
  {
    title: "El vídeo es queda a casa",
    text: "El vídeo no surt del teu dispositiu: els subtítols s'hi enganxen allà mateix. Només enviem l'àudio per transcriure'l.",
  },
  {
    title: "Fet per fer créixer el català",
    text: "Menys temps editant i més temps creant contingut en la nostra llengua.",
  },
];

const FAQ = [
  {
    q: "Picalletra és gratis?",
    a: "Sí. Mentre estem de proves és gratis i no cal registrar-se. I sense marca d'aigua: no som tan dolents.",
  },
  {
    q: "Funciona bé amb el català?",
    a: "I tant! El català és el motiu pel qual existeix Picalletra. No t'enganyarem: de vegades s'equivocarà amb algun nom, però el corregeixes amb un toc.",
  },
  {
    q: "Puc corregir els errors de transcripció?",
    a: "Sí. Pots canviar qualsevol paraula, ajustar els temps i dividir o unir subtítols perquè tot quedi al seu lloc.",
  },
  {
    q: "Serveix per a TikTok, Instagram i YouTube?",
    a: "Sí. Funciona amb els vídeos que fas per a TikTok, Reels, Shorts o YouTube, en MP4, MOV o WebM.",
  },
  {
    q: "El meu vídeo s'envia a algun servidor?",
    a: "El vídeo, no: es queda al teu dispositiu i els subtítols s'hi enganxen allà mateix. El que sí enviem és l'àudio a un servei de transcripció (Groq) per convertir la veu en text.",
  },
  {
    q: "Hi ha marca d'aigua?",
    a: "No. El vídeo és teu i prou.",
  },
  {
    q: "Puc baixar només els subtítols?",
    a: "Sí. Pots exportar el vídeo amb els subtítols enganxats o baixar un fitxer SRT o VTT per fer-lo servir en un altre editor.",
  },
  {
    q: "He d'instal·lar alguna cosa?",
    a: "No. Picalletra és una web: obres el navegador i a picar lletra.",
  },
  {
    q: "Hi haurà una versió de pagament?",
    a: "Sí, aviat hi haurà Premium, amb més minuts i més estils. El que tens ara seguirà sent gratis i sense marca d'aigua.",
  },
];

const btnMain = "pl-btn pl-btn-mel pl-btn-lg";

export default function Home() {
  return (
    <main className="flex-1 bg-paper text-tinta">
      <div className="border-b-[3px] border-tinta bg-bitxo">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-5">
          <Logo />
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[17px] font-semibold">
            <a href="#com" className="hover:underline">
              Com funciona
            </a>
            <a href="#estils" className="hover:underline">
              Estils
            </a>
            <a href="#preguntes" className="hover:underline">
              Preguntes
            </a>
            <NavAccount />
            <Link href="/editor" className="pl-btn pl-btn-mel">
              Comença gratis
            </Link>
          </div>
        </nav>

        <header className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-8 md:grid-cols-[1.2fr_1fr]">
          <div className="flex min-w-0 flex-col gap-7">
            <h1 className="font-display m-0 text-[clamp(42px,5.2vw,72px)] leading-none">
              El català necessita més vídeos. No més hores editant.
            </h1>
            <p className="m-0 text-[clamp(24px,2.4vw,32px)] font-bold leading-tight">Tu crea. Picalletra subtitula.</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/editor" className={btnMain}>
                Va, comencem!
              </Link>
              <span className="text-[17px] font-semibold">Gratis i sense marca d&apos;aigua.</span>
            </div>
          </div>
          <div className="flex justify-center">
            <HeroPhone className="relative w-[min(100%,320px)]">
              <div className="relative aspect-[9/16] overflow-hidden rounded-[36px] border-[3px] border-tinta bg-paper shadow-[6px_6px_0_#1B1410]">
                {/* Fons: paret crema amb puntets, com un plató de casa */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 opacity-60"
                  style={{
                    backgroundImage: "radial-gradient(#F7E2C2 2.5px, transparent 2.5px)",
                    backgroundSize: "18px 18px",
                  }}
                />
                {/* Un «llum» groc darrere el cap */}
                <div aria-hidden="true" className="absolute left-1/2 top-[36%] aspect-square w-[88%] -translate-x-1/2 rounded-full border-[3px] border-tinta bg-mel" />
                <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border-2 border-tinta bg-paper px-2.5 py-0.5 text-xs font-bold">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-bitxo" aria-hidden="true" />
                  REC
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- dibuix oficial d'en Pere, ja optimitzat */}
                <img
                  src="/portada/pere-saluda.webp"
                  alt="En Pere, la mascota de Picalletra, saludant a càmera"
                  width={423}
                  height={313}
                  className="absolute bottom-0 left-[-22%] h-[58%] w-auto max-w-none"
                />
                <p
                  className="font-display absolute inset-x-3 top-[17%] m-0 text-center text-[34px] leading-tight text-white"
                  style={{ WebkitTextStroke: "6px #000", paintOrder: "stroke fill" }}
                >
                  <span className="pl-kara">bon</span> <span className="pl-kara [animation-delay:1s]">dia,</span>{" "}
                  <span className="pl-kara [animation-delay:2s]">bona</span>{" "}
                  <span className="pl-kara [animation-delay:3s]">gent!</span>
                </p>
              </div>
              <span className="absolute -bottom-4 -right-3 -rotate-3 rounded-full border-[3px] border-tinta bg-mel px-4 py-2 font-bold shadow-[3px_3px_0_#1B1410]">
                Sense marca d&apos;aigua
              </span>
            </HeroPhone>
          </div>
        </header>
      </div>

      <ComFunciona />

      <section id="estils" className="border-y-[3px] border-tinta bg-bitxo">
        <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 py-24">
          <h2 className="font-display m-0 text-[clamp(38px,4.4vw,58px)] leading-tight">Que els subtítols també tinguin flow</h2>
          <Reveal>
            <StylePicker />
          </Reveal>
          <p className="m-0 max-w-[34em] text-lg font-medium leading-normal">
            I això només és el començament: a l&apos;editor pots canviar la lletra, el color i la mida de cada estil, i
            n&apos;anirem afegint de nous.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-24">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
          <h2 className="font-display m-0 max-w-[12em] text-[clamp(38px,4.4vw,58px)] leading-tight">
            El català no és un idioma de segona.
          </h2>
          <p className="m-0 max-w-[30em] text-lg leading-normal">
            Les eines de sempre van molt bé fins que els demanes que entenguin un poble català o una expressió que no surt
            al diccionari. Picalletra neix precisament per això.
          </p>
        </div>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-6 p-0">
          {ADVANTAGES.map((a, i) => (
            <Reveal as="li" key={a.title} delay={(i % 3) * 0.06}>
              <div className={`pl-card pl-lift h-full p-6 ${i % 3 === 1 ? "bg-mel" : ""}`}>
                <h3 className="m-0 text-[22px] font-bold tracking-tight">{a.title}</h3>
                <p className="mb-0 mt-2 text-lg leading-normal">{a.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </section>

      <section id="preguntes" className="border-y-[3px] border-tinta bg-bitxo">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-20">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
            <h2 className="font-display m-0 text-[clamp(36px,4vw,52px)] leading-tight">Preguntes freqüents</h2>
            <p className="m-0 max-w-[26em] text-lg leading-normal">
              El que ens pregunten els creadors abans de pujar el primer vídeo.
            </p>
          </div>
          <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FAQ.map((f, i) => (
              <Reveal key={f.q} delay={(i % 3) * 0.05}>
              <details className="group pl-card px-4">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 text-base font-bold leading-snug [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="font-display text-2xl leading-none transition-transform duration-(--pl-settle-dur) ease-(--pl-settle) group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="pl-rise mb-4 mt-0 border-t-2 border-tinta pt-3 text-[15px] leading-normal">{f.a}</p>
              </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-24">
        <div className="flex flex-col items-start gap-6 rounded-[32px] border-[3px] border-tinta bg-tinta p-8 text-paper shadow-[6px_6px_0_#FF4A1C] sm:p-14">
          <h2 className="font-display m-0 max-w-[14em] text-[clamp(38px,5vw,68px)] leading-none">
            Els teus vídeos, amb subtítols que parlen com tu.
          </h2>
          <p className="m-0 max-w-[34em] text-xl font-medium leading-normal">
            Puja el vídeo, deixa que Picalletra faci la feina bruta i dona-li el teu estil. Subtítols animats, que
            pots retocar, i sense marques d&apos;aigua.
          </p>
          <Link href="/editor" className={btnMain}>
            Comença gratis
          </Link>
          <span className="text-[17px] font-semibold text-mel">Sense registre. Sense marca d&apos;aigua. Sense històries.</span>
        </div>
      </section>

      <footer className="border-t-[3px] border-tinta bg-bitxo">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-x-12 gap-y-6 px-5 py-14">
          <Wordmark tone="red" className="text-6xl" />
          <p className="m-0 max-w-[24em] text-lg font-semibold leading-normal">El català, lletra a lletra.</p>
        </div>
      </footer>
    </main>
  );
}
