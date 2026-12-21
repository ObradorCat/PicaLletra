# Picalletra

Subtítols en català per a creadors de contingut. Puges el vídeo, Picalletra l'escolta, t'escriu els
subtítols paraula a paraula, els retoques, els vesteixes i exportes el vídeo amb els subtítols posats
(o el fitxer `.srt`). Sense marca d'aigua.

## Què fa aquesta primera versió

- **Pujar un vídeo** (arrossegant-lo o triant-lo). El vídeo no surt del dispositiu: només se n'envia l'àudio.
- **Transcripció en català** amb Whisper (via Groq). L'àudio es treu al navegador, es passa a 16 kHz i
  es talla en trossos d'~1 minut pels silencis, així cada petició és petita.
- **Editor de text**: corregir paraules, canviar temps, dividir (tecla Enter al cursor), unir, afegir,
  esborrar i desfer.
- **Estils**: 7 estils ràpids (Mel, Auca, Rètol, Net, Titular, Clàssic, Retolador), font, mida, majúscules,
  colors, paraula que sona (color, caixa o salt), contorn, ombra, fons i posició.
- **Exportar**: `.srt`, `.vtt` i **vídeo amb els subtítols cremats**, fet al dispositiu (MP4 a Chrome i
  Safari; WebM en navegadors que no poden fer MP4).
- Es **desa sol** al navegador: si tornes a obrir el mateix vídeo, pots continuar on ho havies deixat.

## Comptes i minuts

Per transcriure cal un compte (enllaç per correu i, si s'activa, Google). El pla gratis té
30 minuts de transcripció al mes; el comptador surt a l'editor i a «El meu compte».
El límit el comprova el servidor: abans d'enviar cada tros d'àudio, en mesura la durada i
la reserva a la base de dades de manera atòmica; si la transcripció falla, es retorna.

Muntatge a Supabase:
1. Executa `supabase/migrations/20261214000000_comptes_i_minuts.sql` al projecte.
2. A Authentication → URL Configuration: Site URL `https://picalletra.vercel.app` i,
   a Redirect URLs, `https://picalletra.vercel.app/**` i `http://localhost:3000/**`.
3. Posa les variables de `.env.example` (Supabase) a Vercel.

Sense variables de Supabase, la web funciona com abans: sense comptes i sense límit.

## Per provar-ho a l'ordinador

Cal tenir [Node.js](https://nodejs.org) 20 o més nou.

```bash
npm install
cp .env.example .env.local   # i hi poses la clau de Groq, si en tens
npm run dev
```

I obres http://localhost:3000.

## Per a qui programa

- Next.js 16 (App Router) + Tailwind 4, TypeScript.
- `src/lib/audio.ts`: extracció d'àudio, tall pels silencis i WAV.
- `src/lib/transcribe.ts` + `src/app/api/transcribe/route.ts`: transcripció per trossos.
- `src/lib/cues.ts`: agrupar paraules en subtítols, dividir, unir, temps de cada paraula.
- `src/lib/render.ts`: dibuixa els subtítols en un canvas. El fan servir la vista prèvia i l'exportació,
  així el que es veu és el que s'exporta.
- `src/lib/exportVideo.ts`: crema els subtítols amb canvas + MediaRecorder.
- `src/lib/server/accounts.ts` + `src/app/api/usage/route.ts`: comptes i minuts al servidor.
- `src/lib/useAccount.ts`, `src/components/LoginForm.tsx`, `src/app/entra`, `src/app/compte`: comptes al navegador.
- Proves: `npm test` (Vitest).

## Premium amb Paddle (amagat)

El Premium (4,99 €/mes o 49 €/any, 10 hores al mes) es cobra amb [Paddle](https://www.paddle.com), que ven
al client i porta l'IVA. Tot queda amagat fins que `NEXT_PUBLIC_PREMIUM_ENABLED=1` (vegeu `.env.example`).

1. A Paddle (primer a *sandbox*): crea el producte «Picalletra Premium» amb dos preus (mensual i anual) i
   copia'n els `pri_...`. Crea una clau d'API i un *client-side token*.
2. A *Developer tools → Notifications*, crea una destinació cap a `https://<domini>/api/paddle/webhook` amb
   els esdeveniments `subscription.*` i `transaction.completed` i copia'n el secret a `PADDLE_WEBHOOK_SECRET`.
3. Posa les variables a Vercel, aplica la migració `supabase/migrations/20261214010000_premium_paddle.sql`
   i encén l'interruptor.

Com funciona: a «El meu compte» la persona tria mensual o anual i s'obre el pagament de Paddle amb el seu
`user_id`. Paddle avisa `/api/paddle/webhook` (signatura comprovada) i el perfil passa a `premium`; el límit de
minuts el llegeix del pla. Amb Premium, «Gestiona la subscripció» obre el portal de Paddle
(`/api/billing/portal`) per canviar la targeta, veure factures o cancel·lar.

## Panell d'administració (`/admin`)

Només hi entren els correus de `ADMIN_EMAILS` (variable del servidor). Cada petició a `/api/admin/*` comprova
la sessió al servidor; amagar la pàgina no és la protecció. Cal aplicar la migració
`supabase/migrations/20261214020000_panell_admin.sql`.

- **Resum**: usuaris, actius, Premium (pagant i regalats), ingressos, minuts i vídeos del mes, gràfics de 30 dies.
- **Usuaris**: cerca per correu, minuts propis, tornar els minuts del mes, regalar Premium (`premium_until`,
  no toca Paddle), blocar (no pot transcriure) i notes.
- **Codis de descompte**: es creen, llisten i desactiven directament a Paddle (`/discounts`).
- **Influencers**: enllaç `/r/<codi>` (galeta 60 dies; el compte s'hi lliga si és nou, 30 dies) i codi de
  Paddle amb el mateix nom (20% els 3 primers mesos). Quan algú que han portat paga per primer cop
  (`transaction.completed`), l'influencer guanya mesos de Premium gratis al seu compte. No es paguen diners.
