"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CueList } from "./CueList";
import { Logo } from "./Logo";
import { Player, type PlayerHandle, type WordRef } from "./Player";
import { StylePanel } from "./StylePanel";
import { buildCuesFromWords, cueAt, regroupCues } from "@/lib/cues";
import { demoCues } from "@/lib/demo";
import { exportBurnedVideo, pickMimeType, type ExportHandle } from "@/lib/exportVideo";
import { DEFAULT_STYLE } from "@/lib/styles";
import { downloadBlob, loadProject, loadStyle, saveProject, saveStyle } from "@/lib/storage";
import { parseSubtitles, toSRT, toVTT } from "@/lib/subtitles";
import {
  LimitReachedError,
  LoginRequiredError,
  NoKeyError,
  transcribeFile,
  type TranscribeStage,
} from "@/lib/transcribe";
import Link from "next/link";
import { LoginForm } from "./LoginForm";
import { UsageMeter } from "./UsageMeter";
import { minutes, remainingSeconds } from "@/lib/plans";
import { useAccount, type Account } from "@/lib/useAccount";
import type { Cue, SubtitleStyle } from "@/lib/types";

type Phase = "pick" | "setup" | "working" | "edit";

export function Editor() {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [phase, setPhase] = useState<Phase>("pick");
  const [cues, setCuesRaw] = useState<Cue[]>([]);
  const [history, setHistory] = useState<Cue[][]>([]);
  // Recuperem l'últim estil que va fer servir la persona.
  const [style, setStyle] = useState<SubtitleStyle>(() => {
    const saved = typeof window !== "undefined" ? loadStyle() : null;
    return saved ? { ...DEFAULT_STYLE, ...saved } : DEFAULT_STYLE;
  });
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState<TranscribeStage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [noKey, setNoKey] = useState(false);
  const [vocabulary, setVocabulary] = useState("");
  const [tab, setTab] = useState<"text" | "style">("text");
  const [selectedWord, setSelectedWord] = useState<WordRef | null>(null);
  const [exporting, setExporting] = useState<{ fraction: number; handle: ExportHandle } | null>(null);
  const account = useAccount();
  const player = useRef<PlayerHandle>(null);
  const srtInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => void (videoUrl && URL.revokeObjectURL(videoUrl)), [videoUrl]);

  // Desa automàticament.
  useEffect(() => {
    if (file && phase === "edit") saveProject(file, cues, style);
  }, [file, phase, cues, style]);
  useEffect(() => saveStyle(style), [style]);

  const setCues = useCallback(
    (next: Cue[], record = true) => {
      if (record) setHistory((h) => [...h.slice(-49), cues]);
      setCuesRaw(next);
    },
    [cues],
  );

  const undo = useCallback(() => {
    if (!history.length) return;
    setCuesRaw(history[history.length - 1]);
    setHistory(history.slice(0, -1));
  }, [history]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey && phase === "edit") {
        const target = e.target as HTMLElement;
        if (target.tagName === "TEXTAREA" || target.tagName === "INPUT") return;
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, undo]);

  const saved = useMemo(() => (file ? loadProject(file) : null), [file]);
  const activeId = useMemo(() => cueAt(cues, time)?.id, [cues, time]);
  const baseName = file ? file.name.replace(/\.[^.]+$/, "") : "subtitols";

  const chooseFile = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("video/") && !f.type.startsWith("audio/")) {
      setError("Això no sembla un vídeo. Prova amb un fitxer MP4, MOV o WebM.");
      return;
    }
    setError(null);
    setNoKey(false);
    setFile(f);
    setVideoUrl(URL.createObjectURL(f));
    setCuesRaw([]);
    setHistory([]);
    setPhase("setup");
  };

  const startTranscription = async () => {
    if (!file) return;
    setError(null);
    setPhase("working");
    try {
      const words = await transcribeFile(file, setProgress, {
        vocabulary,
        token: account.session?.access_token,
        onUsage: account.setUsage,
      });
      if (!words.length) {
        setError("No hem sentit cap paraula. Té veu, aquest vídeo?");
        setPhase("setup");
        return;
      }
      setCues(buildCuesFromWords(words, { maxWords: style.maxWords }), false);
      setPhase("edit");
    } catch (e) {
      if (e instanceof NoKeyError) setNoKey(true);
      else if (e instanceof LoginRequiredError) {
        setError("Entra al teu compte per transcriure.");
        void account.signOut();
      } else if (e instanceof LimitReachedError) {
        setError("T'has quedat sense minuts aquest mes. El dia 1 es tornen a omplir.");
        void account.refreshUsage();
      } else setError(e instanceof Error ? e.message : "Alguna cosa ha fallat.");
      setPhase("setup");
    } finally {
      setProgress(null);
    }
  };

  const importSrt = async (f: File | undefined) => {
    if (!f) return;
    const parsed = parseSubtitles(await f.text());
    if (!parsed.length) {
      setError("No he trobat subtítols dins d'aquest fitxer.");
      return;
    }
    setCues(parsed);
    setPhase("edit");
  };

  const startExport = () => {
    if (!file) return;
    player.current?.pause();
    setError(null);
    const handle = exportBurnedVideo(file, cues, style, (fraction) =>
      setExporting((cur) => (cur ? { ...cur, fraction } : cur)),
    );
    setExporting({ fraction: 0, handle });
    handle.promise
      .then(({ blob, extension }) => downloadBlob(blob, `${baseName}-picalletra.${extension}`))
      .catch((e) => {
        if (e?.name !== "AbortError") setError(e instanceof Error ? e.message : "No s'ha pogut exportar.");
      })
      .finally(() => setExporting(null));
  };

  // Minuts: si el vídeo no hi cap, ho diem abans de començar (el servidor també ho comprova).
  const needsLogin = account.enabled && !account.loading && !account.session;
  const leftSeconds = account.usage ? remainingSeconds(account.usage) : Infinity;
  const tooLong = duration > 0 && duration > leftSeconds + 5;

  // ---------- Pantalles ----------

  if (phase === "pick") {
    return (
      <Shell step={1} account={account}>
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-10">
          <div className="pl-card p-6 sm:p-10">
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
            Quin vídeo subtitulem?
          </h1>
          <p className="mt-3 text-tinta/80">
            El vídeo no surt del teu dispositiu: els subtítols s&apos;hi enganxen allà mateix. Només n&apos;enviem
            l&apos;àudio per transcriure&apos;l.
          </p>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              chooseFile(e.dataTransfer.files[0]);
            }}
            className="mt-8 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-3xl border-[3px] border-dashed border-tinta bg-white px-6 py-14 text-center hover:bg-crema-2"
          >
            <span aria-hidden="true" className="mb-3 grid h-16 w-16 place-items-center rounded-full border-[3px] border-tinta bg-mel text-3xl font-bold shadow-[3px_3px_0_#1B1410]">
              ↑
            </span>
            <span className="text-xl font-bold">Arrossega el vídeo aquí</span>
            <span className="mt-2 text-sm text-tinta/70">o toca per triar-lo · MP4, MOV, WebM</span>
            <input
              type="file"
              accept="video/*,audio/*"
              className="sr-only"
              onChange={(e) => chooseFile(e.target.files?.[0])}
            />
          </label>
          {error && <ErrorBox>{error}</ErrorBox>}
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      step={exporting ? 3 : 2}
      account={account}
      actions={
        phase === "edit" && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={undo}
              disabled={!history.length}
              className="rounded-full px-3 py-2 text-sm font-semibold hover:underline disabled:opacity-40"
            >
              Desfés
            </button>
            <button
              type="button"
              onClick={() => downloadBlob(new Blob([toSRT(cues)], { type: "text/plain" }), `${baseName}.srt`)}
              className="pl-btn text-sm"
            >
              Baixa .srt
            </button>
            <button
              type="button"
              onClick={() => downloadBlob(new Blob([toVTT(cues)], { type: "text/vtt" }), `${baseName}.vtt`)}
              className="pl-btn hidden text-sm sm:inline-flex"
            >
              .vtt
            </button>
            <button
              type="button"
              onClick={startExport}
              disabled={!!exporting || !cues.length}
              className="pl-btn pl-btn-mel"
            >
              Exporta el vídeo
            </button>
          </div>
        )
      }
    >
      <div
        className={`mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 pb-8 pt-6 lg:gap-8 lg:px-6 ${
          phase === "edit" ? "lg:grid-cols-[minmax(0,1fr)_440px]" : "items-start lg:grid-cols-[minmax(0,1fr)_420px]"
        }`}
      >
        {/* L'escenari: el vídeo sobre un fons crema, amb el nom del fitxer a sota */}
        <section className="pl-card pl-stage flex min-w-0 flex-col overflow-hidden p-0" aria-label="Vídeo">
          <div className="flex flex-1 items-center justify-center p-4 sm:p-6">
            {videoUrl && (
              <Player
                ref={player}
                src={videoUrl}
                cues={cues}
                style={style}
                onTime={setTime}
                onDuration={setDuration}
                onStyleChange={phase === "edit" ? setStyle : undefined}
                onCuesChange={setCues}
                selectedWord={selectedWord}
                onSelectWord={setSelectedWord}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t-[3px] border-tinta bg-paper px-4 py-3 text-sm">
            <FileIcon />
            <span className="min-w-0 flex-1 truncate font-bold" title={file?.name}>
              {file?.name}
            </span>
            {duration > 0 && <span className="pl-num font-semibold text-tinta/70">{clock(duration)}</span>}
            {phase !== "working" && (
              <button type="button" onClick={() => setPhase("pick")} className="pl-chip min-h-8 px-3 text-xs">
                Canvia de vídeo
              </button>
            )}
          </div>
        </section>

        <aside
          className={`pl-card flex min-h-0 flex-col p-5 sm:p-6 ${phase === "edit" ? "lg:h-[calc(100vh-8.5rem)]" : ""}`}
        >
          {phase !== "edit" && (
            <div className="mb-5">
              <p className="m-0 text-xs font-bold uppercase tracking-[0.12em] text-tinta/60">Pas 2 de 3</p>
              <h1 className="font-display m-0 mt-1 text-[28px] leading-tight">
                {phase === "working" ? "Escoltant el vídeo…" : "Com fem els subtítols?"}
              </h1>
            </div>
          )}

          {error && <ErrorBox>{error}</ErrorBox>}

          {phase === "setup" && (
            <div className="flex flex-col gap-4">
              {saved && saved.cues.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCues(saved.cues, false);
                    setStyle({ ...DEFAULT_STYLE, ...saved.style });
                    setPhase("edit");
                  }}
                  className="pl-lift group flex w-full items-center gap-3 rounded-2xl border-[3px] border-tinta bg-mel p-4 text-left shadow-[3px_3px_0_#1B1410]"
                >
                  <span aria-hidden="true" className="grid h-10 w-10 flex-none place-items-center rounded-full border-2 border-tinta bg-paper text-lg font-bold">
                    ↺
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">Continua on ho vas deixar</span>
                    <span className="pl-num block text-sm text-tinta/75">
                      {saved.cues.length} subtítols ·{" "}
                      {new Date(saved.savedAt).toLocaleString("ca", { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-xl font-bold transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </button>
              )}

              <div className="rounded-2xl border-[3px] border-tinta bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="m-0 text-lg font-bold">Transcriu-lo en català</h2>
                    <p className="m-0 mt-1 text-sm text-tinta/70">Escoltem el vídeo i t&apos;escrivim els subtítols paraula a paraula.</p>
                  </div>
                  <span className="flex-none -rotate-3 rounded-full border-2 border-tinta bg-mel px-2.5 py-0.5 text-xs font-bold">
                    Recomanat
                  </span>
                </div>
                <label className="mt-4 block text-sm font-semibold">
                  Noms o paraules difícils <span className="font-normal text-tinta/60">(opcional)</span>
                  <input
                    value={vocabulary}
                    onChange={(e) => setVocabulary(e.target.value)}
                    placeholder="p. ex. Picalletra, Vilafranca, Txell"
                    className="mt-1.5 w-full rounded-xl border-2 border-tinta bg-paper px-3 py-2.5 text-base font-normal outline-none placeholder:text-tinta/45 focus:bg-white focus:shadow-[3px_3px_0_#1B1410]"
                  />
                  <span className="mt-1 block text-xs font-normal text-tinta/60">Separa&apos;ls amb comes. Ens ajuda a escriure&apos;ls bé.</span>
                </label>
                {needsLogin ? (
                  <div className="mt-5 border-t-2 border-tinta/15 pt-4">
                    <p className="mb-3 text-sm font-semibold">
                      Entra per transcriure: tens 30 minuts gratis cada mes. El vídeo no es perd, et quedes aquí.
                    </p>
                    <LoginForm next="/editor" compact />
                  </div>
                ) : (
                  <>
                    {tooLong && account.usage && (
                      <p className="mt-4 rounded-xl border-2 border-tinta bg-crema-2 px-4 py-3 text-sm">
                        Aquest vídeo fa <strong>{minutes(duration)} min</strong> i aquest mes et{" "}
                        {Math.floor(leftSeconds / 60) === 1 ? "queda" : "queden"}{" "}
                        <strong>{Math.floor(leftSeconds / 60)} min</strong>. Retalla&apos;l o espera al dia 1, quan es
                        renoven els minuts.
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={startTranscription}
                      disabled={account.loading || tooLong}
                      className="pl-btn pl-btn-mel pl-btn-lg mt-5 w-full"
                    >
                      Fes-me els subtítols
                    </button>
                    {account.usage && !tooLong && duration > 0 && (
                      <p className="pl-num mb-0 mt-2.5 text-center text-xs text-tinta/70">
                        Gastarà uns {minutes(duration)} min dels {Math.floor(leftSeconds / 60)} que et queden aquest mes.
                      </p>
                    )}
                  </>
                )}
              </div>

              {noKey && (
                <div className="rounded-2xl border-[3px] border-tinta bg-white p-5 text-sm">
                  <p className="m-0 font-bold">La transcripció automàtica encara no està activada.</p>
                  <p className="m-0 mt-1 text-tinta/70">Mentrestant, pots provar l&apos;editor amb uns subtítols d&apos;exemple.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCues(demoCues(duration, style.maxWords), false);
                      setPhase("edit");
                    }}
                    className="pl-btn pl-btn-mel mt-3"
                  >
                    Prova amb subtítols d&apos;exemple
                  </button>
                </div>
              )}

              <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.12em] text-tinta/55" aria-hidden="true">
                <span className="h-0.5 flex-1 bg-tinta/15" />o bé<span className="h-0.5 flex-1 bg-tinta/15" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <OptionTile title="Ja tinc un .srt" text="Importa'ls i retoca'ls" onClick={() => srtInput.current?.click()}>
                  <UploadIcon />
                </OptionTile>
                <OptionTile
                  title="Començo en blanc"
                  text="Escriu-los tu mateix"
                  onClick={() => {
                    setCues([], false);
                    setPhase("edit");
                  }}
                >
                  <PenIcon />
                </OptionTile>
              </div>
              <input
                ref={srtInput}
                type="file"
                accept=".srt,.vtt,text/vtt"
                className="sr-only"
                onChange={(e) => importSrt(e.target.files?.[0])}
              />
            </div>
          )}

          {phase === "working" && (
            <div role="status" aria-live="polite">
              <p className="pl-num m-0 text-sm text-tinta/70">
                {progress?.stage === "transcribing"
                  ? `Transcrivint: ${progress.done} de ${progress.total} trossos`
                  : "Traient l'àudio del vídeo"}
              </p>
              <div className="mt-4 h-5 overflow-hidden rounded-full border-[3px] border-tinta bg-white">
                <div
                  className="h-full rounded-full bg-mel transition-[width] duration-(--pl-soft-dur) ease-(--pl-soft)"
                  style={{
                    width:
                      progress?.stage === "transcribing"
                        ? `${10 + (90 * progress.done) / Math.max(1, progress.total)}%`
                        : "6%",
                  }}
                />
              </div>
              <p className="m-0 mt-4 text-sm text-tinta/70">Pots anar mirant el vídeo mentrestant.</p>
            </div>
          )}

          {phase === "edit" && (
            <>
              <div className="mb-4 grid grid-cols-2 gap-2">
                {(["text", "style"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    aria-pressed={tab === t}
                    className="pl-chip"
                  >
                    {t === "text" ? "Text" : "Estil"}
                  </button>
                ))}
              </div>
              {tab === "text" ? (
                <CueList
                  cues={cues}
                  activeId={activeId}
                  duration={duration}
                  onChange={setCues}
                  onSeek={(t) => player.current?.seek(t)}
                  selectedWord={selectedWord}
                  onSelectWord={setSelectedWord}
                />
              ) : (
                <StylePanel
                  style={style}
                  onChange={setStyle}
                  onRegroup={(maxWords) => setCues(regroupCues(cues, maxWords))}
                />
              )}
            </>
          )}
        </aside>
      </div>

      {exporting && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-tinta/70 p-6" role="dialog" aria-modal="true" aria-labelledby="export-title">
          <div className="pl-card w-full max-w-md p-7 text-center">
            <h2 id="export-title" className="font-display text-xl font-bold">
              Cremant els subtítols…
            </h2>
            <p className="mt-2 text-sm text-tinta/70">
              Es fa al teu dispositiu i tarda el mateix que dura el vídeo. No canviïs de pestanya mentrestant.
            </p>
            <div className="mt-6 h-5 overflow-hidden rounded-full border-2 border-tinta bg-crema-2">
              <div className="h-full bg-mel transition-[width] duration-(--pl-soft-dur) ease-(--pl-soft)" style={{ width: `${Math.round(exporting.fraction * 100)}%` }} />
            </div>
            <p className="pl-num mt-2 font-mono text-sm">{Math.round(exporting.fraction * 100)}%</p>
            <button
              type="button"
              onClick={() => exporting.handle.cancel()}
              className="pl-btn mt-5"
            >
              Cancel·la
            </button>
            {pickMimeType()?.includes("webm") && (
              <p className="mt-4 text-xs text-tinta/70">
                Aquest navegador exporta en WebM. Per a MP4, fes servir Chrome o Safari actualitzats.
              </p>
            )}
          </div>
        </div>
      )}
    </Shell>
  );
}

const STEPS = ["Puja", "Revisa", "Exporta"] as const;

function Shell({
  children,
  actions,
  step,
  account,
}: {
  children: React.ReactNode;
  actions?: React.ReactNode;
  step: 1 | 2 | 3;
  account: Account;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-tinta px-4 py-3 lg:px-6">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <Logo />
          <ol className="m-0 flex list-none items-center gap-1 p-0 text-sm font-semibold" aria-label="Passos">
            {STEPS.map((label, i) => {
              const n = i + 1;
              const state = n < step ? "done" : n === step ? "now" : "next";
              return (
                <li key={label} className="flex items-center gap-1" aria-current={state === "now" ? "step" : undefined}>
                  {i > 0 && <span aria-hidden="true" className="mx-0.5 h-[3px] w-5 rounded-full bg-tinta" />}
                  <span
                    className={`flex items-center gap-2 rounded-full border-2 py-1 pl-1 pr-3 ${
                      state === "now"
                        ? "border-tinta bg-mel shadow-[2px_2px_0_#1B1410]"
                        : state === "done"
                          ? "border-tinta bg-paper"
                          : "border-dashed border-tinta"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pl-num grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${
                        state === "next" ? "border-2 border-tinta" : "bg-tinta text-paper"
                      }`}
                    >
                      {state === "done" ? "✓" : n}
                    </span>
                    {label}
                    {state === "done" && <span className="sr-only"> (fet)</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {actions}
          <AccountBadge account={account} />
        </div>
      </header>
      {children}
    </div>
  );
}

function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="m-0 mb-4 flex items-start gap-3 rounded-2xl border-[3px] border-[#A3200A] bg-white px-4 py-3 text-sm font-semibold text-[#A3200A]"
    >
      <span aria-hidden="true" className="grid h-6 w-6 flex-none place-items-center rounded-full bg-[#A3200A] text-xs font-bold text-white">
        !
      </span>
      <span className="pt-0.5">{children}</span>
    </p>
  );
}

/** Al capdamunt: minuts que queden i enllaç al compte, o «Entra». */
function AccountBadge({ account }: { account: Account }) {
  if (!account.enabled || account.loading) return null;
  if (!account.session) {
    return (
      <Link href="/entra?next=/editor" className="rounded-full px-3 py-2 text-sm font-semibold hover:underline">
        Entra
      </Link>
    );
  }
  return (
    <Link href="/compte" className="flex items-center gap-2 rounded-xl px-2 py-1 hover:bg-crema-2" title="El meu compte">
      {account.usage ? <UsageMeter usage={account.usage} compact /> : null}
      <span className="sr-only">El meu compte</span>
      <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full border-2 border-tinta bg-mel text-sm font-bold uppercase">
        {account.email?.[0] ?? "?"}
      </span>
    </Link>
  );
}

function OptionTile({
  title,
  text,
  onClick,
  children,
}: {
  title: string;
  text: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pl-lift flex flex-col items-start gap-2 rounded-2xl border-[3px] border-tinta bg-white p-4 text-left shadow-[3px_3px_0_#1B1410]"
    >
      <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-xl border-2 border-tinta bg-paper">
        {children}
      </span>
      <span className="font-bold leading-tight">{title}</span>
      <span className="text-xs text-tinta/70">{text}</span>
    </button>
  );
}

const iconProps = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function UploadIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 15V4M7 9l5-5 5 5M5 15v4h14v-4" />
    </svg>
  );
}

function PenIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 7l3 3" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg {...iconProps} className="flex-none">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M10 9.5v5l4-2.5z" fill="currentColor" />
    </svg>
  );
}

/** 75.4 → «1:15» */
function clock(seconds: number) {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
