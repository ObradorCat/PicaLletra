import type { ReactNode } from "react";
import s from "./ComFunciona.module.css";

const INK = "#1B1410";
const BITXO = "#FF4A1C";
const MEL = "#FFC531";
const CREMA = "#FFF3E2";

function Circle({ fill, children }: { fill: string; children: ReactNode }) {
  return (
    <svg className={s.icon} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill={fill} stroke={INK} strokeWidth="3" />
      {children}
    </svg>
  );
}

type Step = { title: string; text: string; icon: ReactNode };

const STEPS: Step[] = [
  {
    title: "Grava",
    text: "En Pere grava un vídeo al mercat, parla molt ràpid i amb l’accent tancat.",
    icon: (
      <Circle fill={BITXO}>
        <rect x="22" y="14" width="20" height="34" rx="5" fill={INK} />
        <circle cx="32" cy="22" r="3" fill={BITXO} />
      </Circle>
    ),
  },
  {
    title: "Puja",
    text: "Puja el vídeo a Picalletra, i en un no-res ja té cada lletra.",
    icon: (
      <Circle fill={MEL}>
        <path d="M32 46V20m-11 11 11-11 11 11" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </Circle>
    ),
  },
  {
    title: "Corregeix",
    text: "Una paraula no ha sortit bé? La toques, l’escrius i ja la té.",
    icon: (
      <Circle fill={CREMA}>
        <path d="M18 44l4-12 18-18 8 8-18 18z" fill={MEL} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      </Circle>
    ),
  },
  {
    title: "Dona-li estil",
    text: "Tria la lletra, el color i el bot, i els subtítols ballen a cada mot.",
    icon: (
      <Circle fill={BITXO}>
        <text
          x="32"
          y="42"
          textAnchor="middle"
          className="font-display"
          fontSize="26"
          fill={MEL}
          stroke={INK}
          strokeWidth="2"
          paintOrder="stroke"
        >
          Aa
        </text>
      </Circle>
    ),
  },
  {
    title: "Penja-ho",
    text: "Sense marca d’aigua i a la primera, el penja a TikTok i a la xarxa sencera.",
    icon: (
      <Circle fill={MEL}>
        <path d="M32 14s-11 13-11 21a11 11 0 0 0 22 0c0-8-11-21-11-21z" fill="#7FC8F8" stroke={INK} strokeWidth="3" />
        <path d="M16 16l32 32" stroke={BITXO} strokeWidth="5" strokeLinecap="round" />
      </Circle>
    ),
  },
  {
    title: "Agrada",
    text: "De Lleida a Maó tothom l’ha entès, i en Pere en vol fer un altre, i un altre més.",
    icon: (
      <Circle fill={CREMA}>
        <path d="M32 46s-13-8-13-17a7 7 0 0 1 13-4 7 7 0 0 1 13 4c0 9-13 17-13 17z" fill={BITXO} stroke={INK} strokeWidth="3" />
      </Circle>
    ),
  },
];

/** «Com funciona?»: sis passos curts, cadascun amb una icona i un rodolí. */
export function ComFunciona() {
  return (
    <section id="com" className={s.wrap} aria-labelledby="how-title">
      <header className={s.head}>
        <h2 id="how-title" className={s.title}>
          <span>Com funciona?</span>
        </h2>
        <p className={s.intro}>Sis passos i un rodolí a cada un, com les auques de tota la vida.</p>
      </header>

      <ol className={s.steps}>
        {STEPS.map((step) => (
          <li key={step.title} className={s.step}>
            {step.icon}
            <div>
              <h3 className={s.stepTitle}>{step.title}</h3>
              <p className={s.copy}>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
