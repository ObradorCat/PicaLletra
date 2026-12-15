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
      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 pb-6 pt-5 lg:grid-cols-[minmax(0,1fr)_420px] lg:px-6">
        <div className="min-w-0">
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
          <p className="mt-2 truncate text-center text-sm font-semibold">{file?.name}</p>
        </div>

        <aside className="pl-card flex min-h-0 flex-col p-4 lg:h-[calc(100vh-8rem)]">
          {error && <ErrorBox>{error}</ErrorBox>}

          {phase === "setup" && (
            <div className="space-y-4">
              {saved && saved.cues.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCues(saved.cues, false);
                    setStyle({ ...DEFAULT_STYLE, ...saved.style });
                    setPhase("edit");
                  }}
                  className="w-full rounded-2xl border-2 border-tinta bg-mel p-4 text-left shadow-[3px_3px_0_#1B1410]"
                >
                  <span className="font-semibold">Continua on ho vas deixar</span>
                  <span className="block text-sm text-tinta/70">
                    {saved.cues.length} subtítols desats el {new Date(saved.savedAt).toLocaleString("ca")}
                  </span>
                </button>
              )}

              <div className="rounded-2xl border-2 border-tinta bg-white p-5">
                <h2 className="font-display text-lg font-semibold">Transcriu en català</h2>
                <p className="mt-1 text-sm text-tinta/70">
                  Escoltem el vídeo i t&apos;escrivim els subtítols paraula a paraula.
                </p>
                <label className="mt-4 block text-sm">
                  Noms o paraules difícils <span className="text-tinta/70">(opcional)</span>
                  <input
                    value={vocabulary}
                    onChange={(e) => setVocabulary(e.target.value)}
                    placeholder="p. ex. Picalletra, Vilafranca, Txell"
                    className="mt-1 w-full rounded-lg border-2 border-tinta bg-white px-3 py-2 text-sm placeholder:text-tinta/50"
                  />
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
                      className="pl-btn pl-btn-mel pl-btn-lg mt-4 w-full"
                    >
                      Fes-me els subtítols
                    </button>
                    {account.usage && !tooLong && duration > 0 && (
                      <p className="mt-2 text-center text-xs text-tinta/70">
                        Gastarà uns {minutes(duration)} min dels {Math.floor(leftSeconds / 60)} que et queden aquest mes.
                      </p>
                    )}
                  </>
                )}
              </div>

              {noKey && (
                <div className="rounded-2xl border-2 border-tinta bg-white p-5 text-sm">
                  <p className="font-semibold">La transcripció automàtica encara no està activada.</p>
                  <p className="mt-1 text-tinta/70">
                    Mentrestant, pots provar l&apos;editor amb uns subtítols d&apos;exemple.
                  </p>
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

              <div className="flex flex-wrap gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => srtInput.current?.click()}
                  className="pl-btn text-sm"
                >
                  Ja tinc un .srt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCues([], false);
                    setPhase("edit");
                  }}
                  className="pl-btn text-sm"
                >
                  Començo en blanc
                </button>
                <button
                  type="button"
                  onClick={() => setPhase("pick")}
                  className="rounded-full px-4 py-2 font-semibold hover:underline"
                >
                  Canvia de vídeo
                </button>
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
            <div className="rounded-2xl border-2 border-tinta bg-white p-6" role="status" aria-live="polite">
              <h2 className="font-display text-lg font-semibold">Escoltant el vídeo…</h2>
              <p className="pl-num mt-2 text-sm text-tinta/70">
                {progress?.stage === "transcribing"
                  ? `Transcrivint: ${progress.done} de ${progress.total} trossos`
                  : "Traient l'àudio del vídeo"}
              </p>
              <div className="mt-4 h-4 overflow-hidden rounded-full border-2 border-tinta bg-crema-2">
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
                  {i > 0 && <span aria-hidden="true" className="mx-1 h-0.5 w-4 bg-tinta" />}
                  <span
                    className={`rounded-full border-2 px-3 py-1 ${
                      state === "now"
                        ? "border-tinta bg-mel shadow-[2px_2px_0_#1B1410]"
                        : state === "done"
                          ? "border-tinta bg-paper"
                          : "border-transparent"
                    }`}
                  >
                    {n}. {label}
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
    <p role="alert" className="mb-4 mt-4 rounded-xl border-2 border-tinta bg-white px-4 py-3 text-sm font-semibold text-[#A3200A]">
      {children}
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
