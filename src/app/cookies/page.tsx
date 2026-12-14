import type { Metadata } from "next";
import Link from "next/link";
import { Correu, LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Política de cookies · Picalletra",
  description: "Picalletra no fa servir cookies de publicitat ni d'analítica.",
};

export default function Cookies() {
  return (
    <LegalPage
      title="Política de cookies"
      intro={
        <p className="m-0">
          Resposta curta: <strong>a Picalletra no hi ha cookies de publicitat ni d&apos;analítica</strong>, i per això
          no et sortirà cap bàner de cookies. Només fem servir l&apos;emmagatzematge del navegador imprescindible perquè
          l&apos;eina funcioni.
        </p>
      }
    >
      <h2>1. Què són les cookies</h2>
      <p>
        Les cookies, i altres eines semblants com l&apos;emmagatzematge local del navegador, són petits fitxers que una
        web guarda al teu dispositiu. Algunes són necessàries perquè la web funcioni i d&apos;altres serveixen per
        seguir-te o mostrar-te anuncis. Nosaltres només fem servir les primeres.
      </p>

      <h2>2. Què fem servir</h2>
      <table>
        <thead>
          <tr>
            <th>Nom</th>
            <th>Tipus</th>
            <th>Per a què</th>
            <th>Durada</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>picalletra:projecte:…</td>
            <td>Emmagatzematge local (pròpia)</td>
            <td>Guardar els subtítols del vídeo en què treballes perquè no perdis la feina.</td>
            <td>Fins que l&apos;esborris</td>
          </tr>
          <tr>
            <td>picalletra:estil</td>
            <td>Emmagatzematge local (pròpia)</td>
            <td>Recordar l&apos;últim estil de subtítols que has triat.</td>
            <td>Fins que l&apos;esborris</td>
          </tr>
          <tr>
            <td>sb-…-auth-token</td>
            <td>Emmagatzematge local (pròpia)</td>
            <td>Mantenir-te identificat quan entres al teu compte.</td>
            <td>Fins que tanques la sessió</td>
          </tr>
        </tbody>
      </table>
      <p>
        Totes són tècniques i necessàries per fer servir el servei que demanes, per això la llei (article 22.2 de la
        Llei 34/2002, LSSI) no exigeix demanar-te el consentiment. Aquestes dades es queden al teu dispositiu: no les
        fem servir per seguir-te ni les compartim amb ningú.
      </p>
      <p>
        Les fonts de lletra de la web es serveixen des del nostre propi servidor, i per tant tampoc no et connecten a
        serveis de tercers.
      </p>

      <h2>3. Com esborrar-les</h2>
      <p>
        Pots esborrar-les en qualsevol moment des de la configuració del teu navegador (normalment a «Privacitat» o
        «Dades de navegació»). Si ho fas, perdràs els projectes guardats i hauràs de tornar a entrar al teu compte. Si entres amb Google, la pàgina d&apos;inici de sessió de Google pot fer servir les seves pròpies cookies, segons la seva política.
      </p>

      <h2>4. Si algun dia hi afegim analítica</h2>
      <p>
        Si en el futur volem fer servir cookies que no siguin imprescindibles (per exemple, per comptar visites), et
        demanarem permís abans i actualitzarem aquesta pàgina.
      </p>

      <p>
        Per a qualsevol dubte, escriu-nos a <Correu />. Més informació a la{" "}
        <Link href="/privacitat">política de privacitat</Link>.
      </p>
    </LegalPage>
  );
}
