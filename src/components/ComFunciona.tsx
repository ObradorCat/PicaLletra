import Image from "next/image";
import { LogoIcon, Wordmark } from "./Logo";
import s from "./ComFunciona.module.css";

type Step = {
  n: number;
  alt: string;
  text: string;
  /** On cau el número dins el dibuix (en % del dibuix). */
  badge: [number, number];
};

const STEPS: Step[] = [
  {
    n: 1,
    alt: "En Pere, content, es grava amb el mòbil al costat d'una caixa de taronges i diu «bondiaatothom!»",
    text: "En Pere grava un vídeo al mercat, parla molt ràpid i amb l’accent tancat.",
    badge: [1.23, -9.62],
  },
  {
    n: 2,
    alt: "El vídeo salta a un portàtil amb Picalletra i una barra que es va omplint",
    text: "Puja el vídeo a Picalletra, i en un no-res ja té cada lletra.",
    badge: [-3, -9.71],
  },
  {
    n: 3,
    alt: "Un subtítol «bon dia a tothom» amb la paraula tothom corregida",
    text: "Una paraula no ha sortit bé? La toques, l’escrius i ja la té.",
    badge: [-3, -9.71],
  },
  {
    n: 4,
    alt: "Un vídeo amb el subtítol «això pica!» i els estils Mel, Auca, Rètol i Net",
    text: "Tria la lletra, el color i el bot, i els subtítols ballen a cada mot.",
    badge: [-0.86, -11.87],
  },
  {
    n: 5,
    alt: "Un mòbil amb el vídeo i una gota d'aigua ratllada: sense marca d'aigua",
    text: "Sense marca d’aigua i a la primera, el penja a TikTok i a la xarxa sencera.",
    badge: [-2.57, -11.87],
  },
  {
    n: 6,
    alt: "Tres vídeos amb cors, vistos a Lleida, Girona i Maó",
    text: "De Lleida a Maó tothom l’ha entès, i en Pere en vol fer un altre, i un altre més.",
    badge: [-2.78, -11.87],
  },
];

/** Traços d'espurna com els dels dibuixos. */
function Sparks({ className, flip }: { className: string; flip?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 60 60" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M8 30h18M14 12l12 10M14 48l12-10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** «Com funciona?»: l'auca d'en Pere en sis vinyetes dibuixades. */
export function ComFunciona() {
  return (
    <section id="com" className={s.wrap} aria-labelledby="how-title">
      <header className={s.head}>
        <Sparks className={`${s.spark} ${s.sparkL}`} />
        <div className={s.brand}>
          <LogoIcon size={52} />
          <Wordmark tone="light" className={s.word} />
        </div>
        <span className={s.slash} aria-hidden="true" />
        <h2 id="how-title" className={s.title}>
          <span>Com funciona?</span>
        </h2>
        <Sparks className={`${s.spark} ${s.sparkR}`} flip />
      </header>

      <ol className={s.steps}>
        {STEPS.map((step) => (
          <li key={step.n} className={s.step}>
            <div className={s.visual}>
              <Image
                src={`/com-funciona/${step.n}.webp`}
                alt={step.alt}
                width={467}
                height={278}
                unoptimized
                className={s.img}
              />
              <span
                className={s.number}
                style={{ left: `${step.badge[0]}%`, top: `${step.badge[1]}%` }}
                aria-hidden="true"
              >
                {step.n}
              </span>
            </div>
            <p className={s.copy}>{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
