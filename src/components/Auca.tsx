import type { ReactNode } from "react";

/** «L'auca d'en Pere»: com funciona Picalletra en sis vinyetes amb rodolí. */
const PANELS: { bg: string; lines: [string, string]; art: ReactNode }[] = [
  {
    bg: "#FAF6EE",
    lines: ["En Pere grava un vídeo al mercat,", "parla molt ràpid i amb l’accent tancat."],
    art: (
      <>
        <rect x="0" y="0" width="300" height="34" fill="#FF3B1F"/><path d="M0 34h300" stroke="#000" strokeWidth="4"/><rect x="25" y="0" width="25" height="34" fill="#FAF6EE"/><rect x="75" y="0" width="25" height="34" fill="#FAF6EE"/><rect x="125" y="0" width="25" height="34" fill="#FAF6EE"/><rect x="175" y="0" width="25" height="34" fill="#FAF6EE"/><rect x="225" y="0" width="25" height="34" fill="#FAF6EE"/><rect x="275" y="0" width="25" height="34" fill="#FAF6EE"/><path d="M0 34q25 18 50 0q25 18 50 0q25 18 50 0q25 18 50 0q25 18 50 0q25 18 50 0" fill="#FF3B1F" stroke="#000" strokeWidth="4"/><rect x="118" y="70" width="64" height="104" rx="12" fill="#000"/><rect x="124" y="78" width="52" height="88" rx="6" fill="#3A2A22"/><circle cx="168" cy="88" r="6" fill="#FF3B1F"/><path d="M150 174v22M130 196h40" stroke="#000" strokeWidth="5" strokeLinecap="round"/><circle cx="62" cy="150" r="22" fill="#FFC22E" stroke="#000" strokeWidth="4"/><circle cx="238" cy="150" r="18" fill="#FF3B1F" stroke="#000" strokeWidth="4"/>
      </>
    ),
  },
  {
    bg: "#FFC22E",
    lines: ["Puja el vídeo a Picalletra,", "i en un minut ja té cada lletra."],
    art: (
      <>
        <rect x="60" y="60" width="110" height="80" rx="10" fill="#FAF6EE" stroke="#000" strokeWidth="4"/><path d="M103 84l26 16-26 16z" fill="#000"/><path d="M180 100h40m-14-14 14 14-14 14" stroke="#000" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/><rect x="226" y="58" width="56" height="84" rx="14" fill="#FF3B1F" stroke="#000" strokeWidth="4"/><path d="M235 76h9v40h9v8h-18z" fill="#000"/><path d="M255 76h9v40h9v8h-18z" fill="#000"/><rect x="275" y="72" width="3" height="56" fill="#FFC22E"/>
      </>
    ),
  },
  {
    bg: "#FAF6EE",
    lines: ["Una paraula no ha sortit bé?", "La toca amb el dit i ja la té."],
    art: (
      <>
        <rect x="40" y="56" width="220" height="104" rx="12" fill="#FFFFFF" stroke="#000" strokeWidth="4"/><rect x="60" y="76" width="60" height="14" rx="7" fill="#000"/><rect x="128" y="72" width="72" height="22" rx="6" fill="#FFC22E" stroke="#000" strokeWidth="3"/><rect x="208" y="76" width="34" height="14" rx="7" fill="#000"/><rect x="60" y="110" width="110" height="14" rx="7" fill="#000"/><rect x="178" y="110" width="64" height="14" rx="7" fill="#000"/><path d="M168 98c0-8 10-8 10 0v40l8-4c8-3 14 4 10 10l-18 26h-34l-6-30c-2-8 8-12 12-4l4 10v-48c0-8 10-8 10 0z" fill="#FAF6EE" stroke="#000" strokeWidth="4" strokeLinejoin="round" transform="translate(4 14)"/>
      </>
    ),
  },
  {
    bg: "#FF3B1F",
    lines: ["Tria la lletra, el color i el bot,", "i els subtítols ballen a cada mot."],
    art: (
      <>
        <text x="150" y="118" textAnchor="middle" className="font-display" fontSize="76" fill="#FAF6EE" stroke="#000" strokeWidth="10" paintOrder="stroke">Aa</text><circle cx="78" cy="166" r="16" fill="#FFC22E" stroke="#000" strokeWidth="4"/><circle cx="126" cy="166" r="16" fill="#FAF6EE" stroke="#000" strokeWidth="4"/><circle cx="174" cy="166" r="16" fill="#000"/><circle cx="222" cy="166" r="16" fill="#1E7A46" stroke="#000" strokeWidth="4"/><path d="M60 50q10-14 20 0M220 46q10-14 20 0" stroke="#000" strokeWidth="4" fill="none" strokeLinecap="round"/>
      </>
    ),
  },
  {
    bg: "#FAF6EE",
    lines: ["Sense marca d’aigua i a la primera,", "el penja a TikTok i a la xarxa sencera."],
    art: (
      <>
        <rect x="104" y="30" width="92" height="156" rx="16" fill="#000"/><rect x="112" y="40" width="76" height="136" rx="10" fill="#24343A"/><rect x="120" y="132" width="60" height="16" rx="4" fill="#FFC22E"/><g transform="rotate(-12 224 74)"><rect x="176" y="52" width="104" height="44" rx="10" fill="none" stroke="#FF3B1F" strokeWidth="5"/><text x="228" y="82" textAnchor="middle" className="font-display" fontSize="22" fill="#FF3B1F">net!</text></g><path d="M58 120c-10-14 6-26 14-14 8-12 24 0 14 14l-14 14z" fill="#FF3B1F" stroke="#000" strokeWidth="3"/>
      </>
    ),
  },
  {
    bg: "#FFC22E",
    lines: ["De Lleida a Maó tothom l’ha entès,", "i en Pere en vol fer un altre, i un altre més."],
    art: (
      <>
        <path d="M30 150q60-90 120-40t120-50" stroke="#000" strokeWidth="4" strokeDasharray="10 10" fill="none"/><circle cx="30" cy="150" r="14" fill="#FF3B1F" stroke="#000" strokeWidth="4"/><circle cx="270" cy="60" r="14" fill="#FF3B1F" stroke="#000" strokeWidth="4"/><text x="30" y="190" textAnchor="middle" className="font-sans" fontWeight="700" fontSize="18" fill="#000">Lleida</text><text x="270" y="40" textAnchor="middle" className="font-sans" fontWeight="700" fontSize="18" fill="#000">Maó</text><path d="M150 96c-14-18 8-34 18-18 10-16 32 0 18 18l-18 18z" fill="#FAF6EE" stroke="#000" strokeWidth="4" transform="translate(-18 0)"/>
      </>
    ),
  },
];

export function Auca() {
  return (
    <ol className="grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] border-l-4 border-t-4 border-tinta p-0">
      {PANELS.map((p, i) => (
        <li key={i} className="flex flex-col border-b-4 border-r-4 border-tinta bg-white">
          <div className="relative border-b-4 border-tinta" style={{ background: p.bg }}>
            <svg viewBox="0 0 300 210" className="block h-auto w-full" aria-hidden="true">
              {p.art}
            </svg>
            <span className="font-display absolute left-3 top-2 text-2xl leading-none">{i + 1}</span>
          </div>
          <p className="px-5 pb-6 pt-4 text-center text-[17px] font-semibold leading-snug">
            {p.lines[0]}
            <br />
            {p.lines[1]}
          </p>
        </li>
      ))}
    </ol>
  );
}
