import { LogoIcon, Wordmark } from "./Logo";
import s from "./ComFunciona.module.css";

const INK = "#1B1410";

/** Mòbil petit amb una persona i el subtítol groc. */
function MiniPhone({ width, screen = "#694B3B", skin = "#A88972", caption }: { width: number; screen?: string; skin?: string; caption?: string }) {
  return (
    <svg width={width} viewBox="0 0 112 170" aria-hidden="true">
      <rect x="9" y="5" width="94" height="160" rx="16" fill="#34251F" stroke={INK} strokeWidth="5" />
      <rect x="17" y="13" width="78" height="144" rx="10" fill={screen} />
      <circle cx="56" cy="58" r="17" fill={skin} />
      <path d="M26 157q0-62 30-62t30 62z" fill={skin} opacity=".75" />
      <rect x="21" y="126" width="70" height="18" rx="6" fill="#FFC531" />
      {caption && (
        <text x="56" y="139" textAnchor="middle" className="font-display" fontSize="11" fill={INK}>
          {caption}
        </text>
      )}
    </svg>
  );
}

function Heart({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="#FF4A1C" stroke={INK} strokeWidth="2" />
    </svg>
  );
}

/** «Com funciona?»: l'auca d'en Pere en sis vinyetes. */
export function ComFunciona() {
  return (
    <section id="com" className={s.wrap} aria-labelledby="how-title">
      <header className={s.head}>
        <div>
          <div className={`${s.brand} flex items-center gap-3`}>
            <LogoIcon size={44} />
            <Wordmark tone="light" className="text-2xl" />
          </div>
          <p className={s.kicker}>Fàcil, ràpid i en català</p>
          <h2 id="how-title" className={s.title}>
            Com <span>funciona?</span>
          </h2>
        </div>
        <p className={s.intro}>
          T&apos;ho expliquem amb l&apos;auca d&apos;en Pere: sis vinyetes i un rodolí a cada una, com les de tota la vida.
        </p>
      </header>

      <ol className={s.steps}>
        <li className={s.step}>
          <div className={`${s.visual} ${s.cream}`}>
            <span className={s.number}>1</span>
            <svg className={s.scene} viewBox="0 0 330 190" role="img" aria-label="En Pere grava un vídeo al mercat">
              <path d="M22 52H308V76H22Z" fill="#FF4A1C" stroke={INK} strokeWidth="4" />
              <path d="M22 52h36v24H22zm72 0h36v24H94zm72 0h36v24h-36zm72 0h36v24h-36z" fill="#FFF8EF" />
              <path d="M22 76q18 20 36 0 18 20 36 0 18 20 36 0 18 20 36 0 18 20 36 0 18 20 36 0 18 20 36 0 18 20 36 0" fill="#FFF8EF" stroke={INK} strokeWidth="3" />
              <circle cx="87" cy="111" r="25" fill="#D99B72" stroke={INK} strokeWidth="4" />
              <path d="M66 103q20-31 45-5" fill={INK} stroke={INK} strokeWidth="8" strokeLinecap="round" />
              <path d="M78 121q9 6 18 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M49 185q3-54 39-54 41 0 46 54" fill="#18724A" stroke={INK} strokeWidth="4" />
              <path d="M128 145l22-34" stroke={INK} strokeWidth="8" strokeLinecap="round" />
              <rect x="144" y="91" width="25" height="43" rx="5" fill="#34251F" stroke={INK} strokeWidth="4" transform="rotate(8 144 91)" />
              <circle cx="157" cy="100" r="3" fill="#FF4A1C" />
              <path d="M181 28h123q12 0 12 12v24q0 12-12 12h-65l-17 13 3-13h-44q-12 0-12-12V40q0-12 12-12" fill="#FFF8EF" stroke={INK} strokeWidth="4" />
              <text x="243" y="58" textAnchor="middle" className="font-display" fontSize="15" fill={INK}>
                bondiaatothom!
              </text>
              <rect x="207" y="148" width="106" height="34" fill="#A66C3D" stroke={INK} strokeWidth="4" />
              <g stroke={INK} strokeWidth="3">
                <circle cx="222" cy="141" r="12" fill="#FF4A1C" />
                <circle cx="245" cy="137" r="12" fill="#FFC531" />
                <circle cx="268" cy="140" r="12" fill="#FF4A1C" />
                <circle cx="291" cy="137" r="12" fill="#FFC531" />
              </g>
            </svg>
          </div>
          <div className={s.copy}>
            <p>En Pere grava un vídeo al mercat, parla molt ràpid i amb l&apos;accent tancat.</p>
          </div>
        </li>

        <li className={s.step}>
          <div className={`${s.visual} ${s.yellow}`}>
            <span className={s.number}>2</span>
            <svg className={s.scene} viewBox="0 0 330 190" role="img" aria-label="En Pere puja el vídeo a Picalletra">
              <rect x="18" y="38" width="75" height="112" rx="14" fill="#34251F" stroke={INK} strokeWidth="5" />
              <path d="M47 73l34 21-34 21z" fill="#FFF3E2" />
              <path d="M111 67q30-32 64 0" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
              <path d="M164 50l12 17-21-1" fill={INK} />
              <rect x="112" y="79" width="196" height="91" rx="13" fill="#FFF8EF" stroke={INK} strokeWidth="5" />
              <rect x="128" y="94" width="36" height="36" rx="8" fill="#FF4A1C" />
              <g transform="translate(132 98) scale(.28)">
                <path d="M14 20h17v46h13v14H14z" fill={INK} />
                <path d="M48 20h17v46h13v14H48z" fill={INK} />
                <rect x="80" y="14" width="8" height="72" fill="#FFC531" />
              </g>
              <text x="174" y="119" className="font-sans" fontSize="19" fontWeight="700" fill={INK}>
                pica<tspan fill="#FF4A1C">ll</tspan>etra
              </text>
              <rect x="128" y="146" width="159" height="12" rx="6" fill="none" stroke={INK} strokeWidth="3" />
              <rect x="130" y="148" width="91" height="8" rx="4" fill="#FFC531" />
              <path d="M102 177h218l-12 9H113z" fill={INK} />
            </svg>
          </div>
          <div className={s.copy}>
            <p>Puja el vídeo a Picalletra, i en un no-res ja té cada lletra.</p>
          </div>
        </li>

        <li className={s.step}>
          <div className={`${s.visual} ${s.cream}`}>
            <span className={s.number}>3</span>
            <svg className={s.scene} viewBox="0 0 330 190" role="img" aria-label="Corregeix una paraula del subtítol">
              <rect x="18" y="28" width="294" height="133" rx="18" fill="#34251F" stroke={INK} strokeWidth="5" />
              <rect x="33" y="43" width="264" height="103" rx="12" fill="#4C382E" />
              <rect x="170" y="50" width="111" height="34" rx="8" fill="#FFC531" stroke={INK} strokeWidth="3" />
              <text x="222" y="74" textAnchor="middle" className="font-display" fontSize="18" fill={INK}>
                tothom
              </text>
              <rect x="268" y="56" width="3" height="22" fill={INK} />
              <path d="M225 87v14m0 0l-7-7m7 7l7-7" stroke="#FFC531" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="47" y="105" width="237" height="29" rx="8" fill={INK} />
              <text x="60" y="126" className="font-display" fontSize="17" fill="#FFF8EF">
                bon dia a
              </text>
              <text x="168" y="126" className="font-display" fontSize="17" fill="#FF4A1C">
                totom
              </text>
              <path d="M166 120h64" stroke="#FF4A1C" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <div className={s.copy}>
            <p>Una paraula no ha sortit bé? La toques, l&apos;escrius i ja la té.</p>
          </div>
        </li>

        <li className={s.step}>
          <div className={`${s.visual} ${s.red}`}>
            <span className={s.number}>4</span>
            <div className={s.styleLayout}>
              <MiniPhone width={112} caption="això pica!" />
              <div className={s.styleList} aria-label="Estils">
                <div className={s.chip}>Mel</div>
                <div className={s.chip}>Auca</div>
                <div className={s.chip}>Rètol</div>
                <div className={s.chip}>Net</div>
              </div>
            </div>
          </div>
          <div className={s.copy}>
            <p>Tria la lletra, el color i el bot, i els subtítols ballen a cada mot.</p>
          </div>
        </li>

        <li className={s.step}>
          <div className={`${s.visual} ${s.cream}`}>
            <span className={s.number}>5</span>
            <div className="flex items-center gap-7">
              <MiniPhone width={100} screen="#233A40" skin="#67858B" />
              <div className="flex flex-col items-center">
                <svg width="74" height="74" viewBox="0 0 74 74" aria-label="Sense marca d'aigua" role="img">
                  <path d="M37 10S17 34 17 48a20 20 0 0 0 40 0C57 34 37 10 37 10z" fill="#7FC8F8" stroke={INK} strokeWidth="4" />
                  <circle cx="37" cy="40" r="31" fill="none" stroke="#FF4A1C" strokeWidth="6" />
                  <path d="M15 18l44 44" stroke="#FF4A1C" strokeWidth="6" strokeLinecap="round" />
                </svg>
                <div className={s.stamp}>
                  SENSE MARCA
                  <br />
                  D&apos;AIGUA
                </div>
              </div>
            </div>
          </div>
          <div className={s.copy}>
            <p>Sense marca d&apos;aigua i a la primera, el penja a TikTok i a la xarxa sencera.</p>
          </div>
        </li>

        <li className={s.step}>
          <div className={`${s.visual} ${s.yellow}`}>
            <span className={s.number}>6</span>
            <div className={s.cityRow}>
              {["Lleida", "Girona", "Maó"].map((city) => (
                <div key={city} className={s.city}>
                  <Heart />
                  <MiniPhone width={62} />
                  <span>{city}</span>
                </div>
              ))}
            </div>
          </div>
          <div className={s.copy}>
            <p>De Lleida a Maó tothom l&apos;ha entès, i en Pere en vol fer un altre, i un altre més.</p>
          </div>
        </li>
      </ol>
    </section>
  );
}
