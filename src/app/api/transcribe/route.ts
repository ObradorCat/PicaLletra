/**
 * Rep un tros d'àudio (WAV curt) i el transcriu en català amb Whisper.
 *
 * Per defecte fa servir l'API de Groq (compatible amb OpenAI).
 * Variables d'entorn:
 *   GROQ_API_KEY            clau de Groq (obligatòria per transcriure de veritat)
 *   TRANSCRIBE_API_URL      per canviar de servei (per defecte, Groq)
 *   TRANSCRIBE_MODEL        model (per defecte whisper-large-v3)
 *
 * Si els comptes estan activats (Supabase configurat), cal haver entrat i cada tros
 * descompta la seva durada dels minuts del mes abans d'enviar-lo a transcriure.
 */

import { accountsEnabled, logTranscription, refundSeconds, reserveSeconds, userFromRequest } from "@/lib/server/accounts";
import type { Usage } from "@/lib/plans";
import { wavDurationSeconds } from "@/lib/wav";

const DEFAULT_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const MAX_BYTES = 4 * 1024 * 1024; // els trossos que enviem fan ~2 MB

interface ApiWord {
  word: string;
  start: number;
  end: number;
}
interface ApiSegment {
  text: string;
  start: number;
  end: number;
}

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "no-key", message: "Encara no hi ha cap clau del servei de transcripció configurada." },
      { status: 501 },
    );
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof Blob)) {
    return Response.json({ error: "no-file", message: "No ha arribat cap àudio." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "too-big", message: "El tros d'àudio és massa gran." }, { status: 413 });
  }
  const prompt = form.get("prompt");
  // Identificador del vídeo (tots els trossos d'un mateix vídeo el comparteixen).
  const rawJob = form.get("job");
  const jobId = typeof rawJob === "string" && /^[0-9a-f-]{36}$/i.test(rawJob) ? rawJob : null;

  // Comptes i límit de minuts.
  let userId: string | null = null;
  let seconds = 0;
  let usage: Usage | null = null;
  if (accountsEnabled()) {
    userId = await userFromRequest(request);
    if (!userId) {
      return Response.json(
        { error: "login", message: "Entra al teu compte per transcriure." },
        { status: 401 },
      );
    }
    const duration = wavDurationSeconds(await file.arrayBuffer());
    if (duration === null) {
      return Response.json({ error: "bad-audio", message: "L'àudio no té el format esperat." }, { status: 400 });
    }
    seconds = duration;
    const reserved = await reserveSeconds(userId, seconds);
    if (reserved === "blocked") {
      return Response.json(
        { error: "blocked", message: "Aquest compte està blocat. Escriu-nos si creus que és un error." },
        { status: 403 },
      );
    }
    usage = reserved;
    if (!usage) {
      return Response.json(
        { error: "limit", message: "Has arribat al límit de minuts d'aquest mes." },
        { status: 402 },
      );
    }
  }

  const body = new FormData();
  body.append("file", file, "audio.wav");
  body.append("model", process.env.TRANSCRIBE_MODEL ?? "whisper-large-v3");
  body.append("language", "ca");
  body.append("response_format", "verbose_json");
  body.append("timestamp_granularities[]", "word");
  body.append("timestamp_granularities[]", "segment");
  body.append("temperature", "0");
  if (typeof prompt === "string" && prompt.trim()) body.append("prompt", prompt.slice(0, 800));

  const res = await fetch(process.env.TRANSCRIBE_API_URL ?? DEFAULT_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body,
  }).catch(() => null);

  if (!res?.ok) {
    if (userId) await refundSeconds(userId, seconds);
    if (accountsEnabled()) await logTranscription({ userId, jobId, seconds, ok: false });
    if (!res) {
      return Response.json({ error: "upstream", message: "El servei de transcripció ha fallat." }, { status: 502 });
    }
    const detail = await res.text().catch(() => "");
    console.error("Error de transcripció", res.status, detail.slice(0, 500));
    return Response.json(
      {
        error: "upstream",
        message:
          res.status === 429
            ? "El servei de transcripció està saturat. Torna-ho a provar d'aquí a una estona."
            : "El servei de transcripció ha fallat.",
      },
      { status: 502 },
    );
  }

  const data = (await res.json()) as { text?: string; words?: ApiWord[]; segments?: ApiSegment[] };
  let words = (data.words ?? []).map((w) => ({ text: w.word.trim(), start: w.start, end: w.end }));

  // Si el servei no dona paraules, les repartim dins de cada segment.
  if (!words.length && data.segments?.length) {
    words = data.segments.flatMap((s) => {
      const tokens = s.text.trim().split(/\s+/).filter(Boolean);
      const step = (s.end - s.start) / Math.max(1, tokens.length);
      return tokens.map((t, i) => ({ text: t, start: s.start + i * step, end: s.start + (i + 1) * step }));
    });
  }

  if (accountsEnabled()) await logTranscription({ userId, jobId, seconds, ok: true });
  return Response.json({ text: data.text ?? "", words: words.filter((w) => w.text), usage });
}
