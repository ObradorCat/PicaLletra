const WORDS = ["subtítols en català", "sense marca d'aigua", "tu crea", "picalletra subtitula", "de Lleida a Maó", "lletra a lletra"];

/** Cinta de text que corre a poc a poc. */
export function Cinta() {
  const run = (
    <span className="flex shrink-0 items-center">
      {WORDS.map((w) => (
        <span key={w} className="font-display flex items-center gap-6 px-6 py-3 text-2xl">
          {w}
          <span aria-hidden="true" className="inline-block h-6 w-1.5 rounded-full bg-bitxo" />
        </span>
      ))}
    </span>
  );
  return (
    <div className="pl-cinta" aria-hidden="true">
      <div className="pl-cinta-track">
        {run}
        {run}
      </div>
    </div>
  );
}
