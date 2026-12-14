import type { ReactNode } from "react";

/** «L'auca d'en Pere»: com funciona Picalletra en sis vinyetes amb rodolí. */
const PANELS: { bg: string; lines: [string, string]; art: ReactNode }[] = [
  {
    bg: "#FFF3E2",
    lines: ["En Pere grava un vídeo al mercat,", "parla molt ràpid i amb l’accent tancat."],
    art: (
      <>
        <rect x="0" y="0" width="300" height="30" fill="#FF4A1C"/><rect x="25" y="0" width="25" height="30" fill="#FFF3E2"/><rect x="75" y="0" width="25" height="30" fill="#FFF3E2"/><rect x="125" y="0" width="25" height="30" fill="#FFF3E2"/><rect x="175" y="0" width="25" height="30" fill="#FFF3E2"/><rect x="225" y="0" width="25" height="30" fill="#FFF3E2"/><rect x="275" y="0" width="25" height="30" fill="#FFF3E2"/><path d="M0 30q12.5 16 25 0q12.5 16 25 0q12.5 16 25 0q12.5 16 25 0q12.5 16 25 0q12.5 16 25 0q12.5 16 25 0q12.5 16 25 0q12.5 16 25 0q12.5 16 25 0q12.5 16 25 0q12.5 16 25 0" fill="#FF4A1C" stroke="#1B1410" strokeWidth="4" strokeLinejoin="round"/><rect x="168" y="150" width="122" height="60" fill="#B5733A" stroke="#1B1410" strokeWidth="4" strokeLinejoin="round"/><path d="M168 172h122" stroke="#1B1410" strokeWidth="3"/><circle cx="184" cy="142" r="11" fill="#FF4A1C" stroke="#1B1410" strokeWidth="3"/><circle cx="206" cy="142" r="11" fill="#FFC531" stroke="#1B1410" strokeWidth="3"/><circle cx="228" cy="142" r="11" fill="#FF4A1C" stroke="#1B1410" strokeWidth="3"/><circle cx="250" cy="142" r="11" fill="#FFC531" stroke="#1B1410" strokeWidth="3"/><circle cx="272" cy="142" r="11" fill="#FF4A1C" stroke="#1B1410" strokeWidth="3"/><circle cx="195" cy="128" r="11" fill="#FFC531" stroke="#1B1410" strokeWidth="3"/><circle cx="217" cy="128" r="11" fill="#FF4A1C" stroke="#1B1410" strokeWidth="3"/><circle cx="239" cy="128" r="11" fill="#FFC531" stroke="#1B1410" strokeWidth="3"/><circle cx="261" cy="128" r="11" fill="#FF4A1C" stroke="#1B1410" strokeWidth="3"/><circle cx="88" cy="96" r="24" fill="#E8B48A" stroke="#1B1410" strokeWidth="4" strokeLinejoin="round"/><path d="M64 92q4-30 30-26q20 2 18 20q-14-8-30 0z" fill="#1B1410"/><path d="M44 210q2-62 44-62q42 0 44 62z" fill="#1B6B3A" stroke="#1B1410" strokeWidth="4" strokeLinejoin="round"/><path d="M118 172q16-14 18-42" stroke="#1B1410" strokeWidth="12" strokeLinecap="round" fill="none"/><path d="M118 172q16-14 18-42" stroke="#1B6B3A" strokeWidth="6" strokeLinecap="round" fill="none"/><rect x="124" y="88" width="30" height="52" rx="5" fill="#1B1410"/><rect x="129" y="96" width="20" height="36" rx="3" fill="#3A2A22"/><circle cx="146" cy="102" r="4" fill="#FF4A1C"/><path d="M80 106q8 6 14 0" stroke="#1B1410" strokeWidth="3" fill="none" strokeLinecap="round"/><path d="M140 44h138a12 12 0 0 1 12 12v24a12 12 0 0 1-12 12h-104l-14 12 2-12h-22a12 12 0 0 1-12-12v-24a12 12 0 0 1 12-12z" fill="#FFFFFF" stroke="#1B1410" strokeWidth="4" strokeLinejoin="round"/><text x="209" y="73" textAnchor="middle" className="font-display" fontSize="16" fill="#1B1410">bondiaatothom!</text>
      </>
    ),
  },
  {
    bg: "#FFC531",
    lines: ["Puja el vídeo a Picalletra,", "i en un minut ja té cada lletra."],
    art: (
      <>
        <rect x="30" y="52" width="56" height="100" rx="10" fill="#1B1410"/><rect x="35" y="60" width="46" height="84" rx="6" fill="#3A2A22"/><path d="M52 92l16 10-16 10z" fill="#FFF3E2"/><path d="M96 80q30-30 60 0" stroke="#1B1410" strokeWidth="5" fill="none" strokeLinecap="round"/><path d="M146 66l12 16-20 2z" fill="#1B1410"/><rect x="130" y="92" width="140" height="88" rx="10" fill="#1B1410"/><rect x="138" y="100" width="124" height="70" rx="4" fill="#FFF3E2"/><path d="M116 180h168l-10 14H126z" fill="#1B1410"/><rect x="150" y="110" width="30" height="30" rx="7" fill="#FF4A1C"/><path d="M155 116h5v14h4v4h-9zM166 116h5v14h4v4h-9z" fill="#1B1410"/><rect x="176" y="114" width="2" height="22" fill="#FFC531"/><rect x="188" y="114" width="62" height="8" rx="4" fill="#1B1410"/><rect x="188" y="128" width="44" height="8" rx="4" fill="#1B1410" opacity=".4"/><rect x="150" y="150" width="100" height="10" rx="5" fill="#FFFFFF" stroke="#1B1410" strokeWidth="2"/><rect x="150" y="150" width="70" height="10" rx="5" fill="#FFC531" stroke="#1B1410" strokeWidth="2"/>
      </>
    ),
  },
  {
    bg: "#FFF3E2",
    lines: ["Una paraula no ha sortit bé?", "La toques, l’escrius i ja la té."],
    art: (
      <>
        <rect x="20" y="40" width="260" height="140" rx="16" fill="#3A2A22" stroke="#1B1410" strokeWidth="4" strokeLinejoin="round"/><rect x="38" y="118" width="224" height="40" rx="8" fill="#1B1410"/><text x="56" y="146" className="font-display" fontSize="22" fill="#FFFFFF">bon dia a</text><text x="170" y="146" className="font-display" fontSize="22" fill="#FF4A1C">totom</text><path d="M168 138h70" stroke="#FF4A1C" strokeWidth="4" strokeLinecap="round"/><rect x="150" y="62" width="104" height="38" rx="10" fill="#FFC531" stroke="#1B1410" strokeWidth="4" strokeLinejoin="round"/><text x="196" y="89" textAnchor="middle" className="font-display" fontSize="22" fill="#1B1410">tothom</text><rect x="246" y="68" width="4" height="26" fill="#1B1410"/><path d="M200 102v10" stroke="#1B1410" strokeWidth="4" strokeLinecap="round"/><path d="M193 108l7 8 7-8" stroke="#1B1410" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      </>
    ),
  },
  {
    bg: "#FF4A1C",
    lines: ["Tria la lletra, el color i el bot,", "i els subtítols ballen a cada mot."],
    art: (
      <>
        <rect x="28" y="20" width="96" height="172" rx="17" fill="#1B1410"/><rect x="33" y="28" width="86" height="156" rx="10" fill="#3A2A22"/><circle cx="76" cy="70" r="16" fill="#8A6A55"/><path d="M48 184q0-58 28-58t28 58z" fill="#6E5242"/><text x="76" y="150" textAnchor="middle" className="font-display" fontSize="16" fill="#FFFFFF" stroke="#1B1410" strokeWidth="5" paintOrder="stroke">això <tspan fill="#FFC531">pica</tspan></text><rect x="150" y="46" width="120" height="32" rx="16" fill="#FFC531" stroke="#1B1410" strokeWidth="3"/><text x="210.0" y="68" textAnchor="middle" className="font-sans" fontWeight="700" fontSize="15" fill="#1B1410">Mel</text><rect x="150" y="90" width="120" height="32" rx="16" fill="#FFF3E2" stroke="#1B1410" strokeWidth="3"/><text x="210.0" y="112" textAnchor="middle" className="font-sans" fontWeight="700" fontSize="15" fill="#1B1410">Auca</text><rect x="150" y="134" width="120" height="32" rx="16" fill="#FFF3E2" stroke="#1B1410" strokeWidth="3"/><text x="210.0" y="156" textAnchor="middle" className="font-sans" fontWeight="700" fontSize="15" fill="#1B1410">Rètol</text>
      </>
    ),
  },
  {
    bg: "#FFF3E2",
    lines: ["Sense marca d’aigua i a la primera,", "el penja a TikTok i a la xarxa sencera."],
    art: (
      <>
        <rect x="40" y="22" width="92" height="168" rx="17" fill="#1B1410"/><rect x="45" y="30" width="82" height="152" rx="9" fill="#24343A"/><circle cx="86" cy="76" r="16" fill="#5D7C86"/><path d="M58 182q0-58 28-58t28 58z" fill="#43606A"/><rect x="54" y="140" width="64" height="16" rx="4" fill="#FFC531"/><g transform="translate(160 40)"><path d="M30 4C30 4 8 30 8 46a22 22 0 0 0 44 0C52 30 30 4 30 4z" fill="#7FC8F8" stroke="#1B1410" strokeWidth="4" strokeLinejoin="round"/><circle cx="30" cy="44" r="34" fill="none" stroke="#FF4A1C" strokeWidth="7"/><path d="M6 20l48 48" stroke="#FF4A1C" strokeWidth="7" strokeLinecap="round"/></g><text x="190" y="140" textAnchor="middle" className="font-sans" fontWeight="700" fontSize="15" fill="#1B1410">sense marca</text><text x="190" y="158" textAnchor="middle" className="font-sans" fontWeight="700" fontSize="15" fill="#1B1410">d’aigua</text><path d="M150 180c-6-8 4-14 8-8 4-6 14 0 8 8l-8 8z" fill="#FF4A1C" stroke="#1B1410" strokeWidth="2.5"/><path d="M226 184c-6-8 4-14 8-8 4-6 14 0 8 8l-8 8z" fill="#FF4A1C" stroke="#1B1410" strokeWidth="2.5"/>
      </>
    ),
  },
  {
    bg: "#FFC531",
    lines: ["De Lleida a Maó tothom l’ha entès,", "i en Pere en vol fer un altre, i un altre més."],
    art: (
      <>
        <rect x="44" y="40" width="64" height="112" rx="12" fill="#1B1410"/><rect x="49" y="48" width="54" height="96" rx="6" fill="#3A2A22"/><circle cx="76" cy="78" r="12" fill="#8A6A55"/><path d="M56 144q0-40 20-40t20 40z" fill="#6E5242"/><rect x="56" y="120" width="40" height="8" rx="3" fill="#FFC531"/><path d="M70 26c-6-8 4-14 6-8 2-6 12 0 6 8l-6 7z" fill="#FF4A1C" stroke="#1B1410" strokeWidth="2.5"/><text x="76" y="180" textAnchor="middle" className="font-sans" fontWeight="700" fontSize="16" fill="#1B1410">Lleida</text><rect x="130" y="40" width="64" height="112" rx="12" fill="#1B1410"/><rect x="135" y="48" width="54" height="96" rx="6" fill="#3A2A22"/><circle cx="162" cy="78" r="12" fill="#8A6A55"/><path d="M142 144q0-40 20-40t20 40z" fill="#6E5242"/><rect x="142" y="120" width="40" height="8" rx="3" fill="#FFC531"/><path d="M156 26c-6-8 4-14 6-8 2-6 12 0 6 8l-6 7z" fill="#FF4A1C" stroke="#1B1410" strokeWidth="2.5"/><text x="162" y="180" textAnchor="middle" className="font-sans" fontWeight="700" fontSize="16" fill="#1B1410">Girona</text><rect x="216" y="40" width="64" height="112" rx="12" fill="#1B1410"/><rect x="221" y="48" width="54" height="96" rx="6" fill="#3A2A22"/><circle cx="248" cy="78" r="12" fill="#8A6A55"/><path d="M228 144q0-40 20-40t20 40z" fill="#6E5242"/><rect x="228" y="120" width="40" height="8" rx="3" fill="#FFC531"/><path d="M242 26c-6-8 4-14 6-8 2-6 12 0 6 8l-6 7z" fill="#FF4A1C" stroke="#1B1410" strokeWidth="2.5"/><text x="248" y="180" textAnchor="middle" className="font-sans" fontWeight="700" fontSize="16" fill="#1B1410">Maó</text>
      </>
    ),
  },
];

export function Auca() {
  return (
    <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-6 p-0">
      {PANELS.map((p, i) => (
        <li key={i} className="pl-card flex flex-col overflow-hidden">
          <div className="relative border-b-[3px] border-tinta" style={{ background: p.bg }}>
            <svg viewBox="0 0 300 210" className="block h-auto w-full" aria-hidden="true">
              {p.art}
            </svg>
            <span className="absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-full border-[3px] border-tinta bg-mel text-base font-bold">
              {i + 1}
            </span>
          </div>
          <p className="m-0 px-5 pb-6 pt-4 text-center text-[17px] font-semibold leading-snug">
            {p.lines[0]}
            <br />
            {p.lines[1]}
          </p>
        </li>
      ))}
    </ol>
  );
}
