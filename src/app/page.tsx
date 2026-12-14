import Link from "next/link";
import { Auca } from "@/components/Auca";
import { Logo, Wordmark } from "@/components/Logo";
import { StylePicker } from "@/components/StylePicker";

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
            <Link href="/editor" className="pl-btn pl-btn-mel">
              Comença gratis
            </Link>
          </div>
        </nav>

        <header className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-8 md:grid-cols-[1.2fr_1fr]">
          <div className="flex min-w-0 flex-col gap-7">
            <h1 className="font-display m-0 text-[clamp(46px,6.2vw,86px)] leading-none">
              Els teus vídeos, amb subtítols que parlen com tu.
            </h1>
            <p className="m-0 max-w-[34em] text-[clamp(18px,1.6vw,21px)] font-medium leading-normal">
              Puja el vídeo, deixa que Picalletra faci la feina bruta i dona-li el teu estil. Subtítols animats, que
              pots retocar, i sense marques d&apos;aigua.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/editor" className={btnMain}>
                Comença gratis
              </Link>
              <span className="text-[17px] font-semibold">Sense registre. Sense marca d&apos;aigua. Sense històries.</span>
            </div>
          </div>
          <div className="flex justify-center">
            <div className="relative w-[min(100%,320px)] rotate-2">
              <div className="relative aspect-[9/16] overflow-hidden rounded-[36px] border-[3px] border-tinta bg-[#3A2A22] shadow-[6px_6px_0_#1B1410]">
                <div className="absolute left-1/2 top-[16%] aspect-square w-[38%] -translate-x-1/2 rounded-full bg-[#8A6A55]" />
                <div className="absolute left-1/2 top-[38%] h-[70%] w-[76%] -translate-x-1/2 rounded-t-[120px] bg-[#6E5242]" />
                <p
                  className="font-display absolute inset-x-3 bottom-[18%] m-0 text-center text-[34px] leading-tight text-white"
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
            </div>
          </div>
        </header>
      </div>

      <section id="com" className="mx-auto max-w-6xl px-5 py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
          <h2 className="font-display m-0 text-[clamp(38px,4.4vw,58px)] leading-tight">Com funciona?</h2>
          <p className="m-0 max-w-[30em] text-lg leading-normal">
            T&apos;ho expliquem amb l&apos;auca d&apos;en Pere: sis vinyetes i un rodolí a cada una, com les de tota la
            vida.
          </p>
        </div>
        <Auca />
      </section>

      <section id="estils" className="border-y-[3px] border-tinta bg-bitxo">
        <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 py-24">
          <h2 className="font-display m-0 text-[clamp(38px,4.4vw,58px)] leading-tight">Que els subtítols també tinguin flow</h2>
          <StylePicker />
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
            <li key={a.title} className={`pl-card p-6 ${i % 3 === 1 ? "bg-mel" : ""}`}>
              <h3 className="m-0 text-[22px] font-bold tracking-tight">{a.title}</h3>
              <p className="mb-0 mt-2 text-lg leading-normal">{a.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="preguntes" className="border-y-[3px] border-tinta bg-bitxo">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 md:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="font-display m-0 text-[clamp(38px,4.4vw,58px)] leading-tight">Preguntes freqüents</h2>
            <p className="mb-0 mt-4 max-w-[22em] text-lg leading-normal">
              El que ens pregunten els creadors abans de pujar el primer vídeo.
            </p>
          </div>
          <div className="flex flex-col gap-4">
            {FAQ.map((f) => (
              <details key={f.q} className="group pl-card px-5">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="font-display text-3xl leading-none transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mb-5 mt-0 max-w-[36em] border-t-2 border-tinta pt-4 text-[17px] leading-normal">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-24">
        <div className="flex flex-col items-start gap-6 rounded-[32px] border-[3px] border-tinta bg-tinta p-8 text-paper shadow-[6px_6px_0_#FF4A1C] sm:p-14">
          <h2 className="font-display m-0 max-w-[14em] text-[clamp(38px,5vw,68px)] leading-none">
            El català necessita més vídeos. No més hores editant.
          </h2>
          <p className="m-0 text-2xl font-bold text-mel">Tu crea. Picalletra subtitula.</p>
          <Link href="/editor" className={btnMain}>
            Va, comencem!
          </Link>
          <span className="text-[17px] font-semibold">Gratis i sense marca d&apos;aigua.</span>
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
