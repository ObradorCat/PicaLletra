import type { Metadata } from "next";
import Link from "next/link";
import { Correu, Dada, LegalPage } from "@/components/legal/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Política de privacitat · Picalletra",
  description: "Quines dades tracta Picalletra, per a què, amb qui les compartim i quins drets tens.",
};

export default function Privacitat() {
  return (
    <LegalPage
      title="Política de privacitat"
      intro={
        <p className="m-0">
          A Picalletra volem tractar les mínimes dades possibles. El teu vídeo no surt mai del teu dispositiu: els
          subtítols s&apos;hi enganxen allà mateix. Aquí t&apos;expliquem amb detall què fem amb les dades que sí que
          tractem, d&apos;acord amb el Reglament general de protecció de dades (RGPD, Reglament UE 2016/679) i la Llei
          orgànica 3/2018 de protecció de dades personals i garantia dels drets digitals (LOPDGDD).
        </p>
      }
    >
      <h2>1. Qui és el responsable de les teves dades</h2>
      <ul>
        <li>
          Titular: <Dada valor={LEGAL.titular} falta="nom i cognoms" />
        </li>
        <li>
          NIF: <Dada valor={LEGAL.nif} falta="NIF" />
        </li>
        <li>
          Adreça: <Dada valor={LEGAL.adreca} falta="adreça postal" />
        </li>
        <li>
          Correu de contacte: <Correu />
        </li>
      </ul>

      <h2>2. Quines dades tractem i per què</h2>
      <table>
        <thead>
          <tr>
            <th>Dades</th>
            <th>Per a què</th>
            <th>Base legal</th>
            <th>Quant de temps</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>El vídeo que puges</td>
            <td>Cap. Es processa al teu navegador i no ens arriba mai.</td>
            <td>—</td>
            <td>—</td>
          </tr>
          <tr>
            <td>L&apos;àudio del vídeo, en trossos curts</td>
            <td>Convertir la veu en text (transcripció) perquè puguis fer els subtítols.</td>
            <td>Prestar-te el servei que ens demanes (art. 6.1.b RGPD).</td>
            <td>
              Nosaltres no el guardem: el passem al servei de transcripció i en recollim el text. Mira l&apos;apartat 3
              per saber què en fa el proveïdor.
            </td>
          </tr>
          <tr>
            <td>Els teus projectes i estils (text dels subtítols, temps, colors)</td>
            <td>Que no perdis la feina si tanques la pestanya.</td>
            <td>Prestar-te el servei (art. 6.1.b RGPD).</td>
            <td>Es guarden només al teu navegador. Els pots esborrar quan vulguis netejant les dades del navegador.</td>
          </tr>
          <tr>
            <td>Dades tècniques de connexió (adreça IP, navegador, data i hora de les peticions)</td>
            <td>Fer funcionar la web, evitar abusos i resoldre errors.</td>
            <td>Interès legítim en la seguretat i el bon funcionament del servei (art. 6.1.f RGPD).</td>
            <td>Els registres del servidor es guarden un temps curt i després s&apos;esborren automàticament.</td>
          </tr>
          <tr>
            <td>
              Si et crees un compte: correu electrònic, dades d&apos;accés, el pla que tens i els minuts que has fet
              servir cada mes. Si entres amb Google, rebem de Google el teu correu i el nom del compte.
            </td>
            <td>Identificar-te, guardar el teu compte i controlar els límits d&apos;ús de la versió gratuïta.</td>
            <td>Prestar-te el servei (art. 6.1.b RGPD).</td>
            <td>Mentre tinguis el compte. Quan l&apos;esborres, eliminem les dades, excepte el que la llei ens obligui a guardar.</td>
          </tr>
          <tr>
            <td>Els missatges que ens envies</td>
            <td>Respondre&apos;t.</td>
            <td>El teu consentiment en escriure&apos;ns i el nostre interès legítim en atendre&apos;t.</td>
            <td>El temps necessari per resoldre la consulta.</td>
          </tr>
        </tbody>
      </table>
      <p>
        No venem les teves dades, no les fem servir per a publicitat i no prenem decisions automatitzades que et
        produeixin efectes jurídics. Tampoc fem servir el teu àudio ni els teus textos per entrenar cap model.
      </p>

      <h3>Versió Premium</h3>
      <p>
        Les compres de la versió Premium les gestiona <strong>Paddle</strong> (Paddle.com Market Ltd, Regne Unit),
        que actua com a venedor (&laquo;merchant of record&raquo;): és qui cobra, emet les factures, aplica l&apos;IVA
        i tramita els reemborsaments. Paddle tracta les teves dades de pagament i facturació com a responsable propi,
        segons la seva{" "}
        <a href="https://www.paddle.com/legal/privacy" target="_blank" rel="noopener noreferrer">
          política de privacitat
        </a>
        . Picalletra no veu ni guarda les dades de la teva targeta: només rep i guarda la informació necessària per activar el
        teu Premium: l&apos;identificador de client i de subscripció de Paddle, l&apos;estat de la subscripció i quan
        acaba el període pagat.
      </p>

      <h2>3. Amb qui compartim les dades</h2>
      <p>
        Per fer funcionar Picalletra fem servir alguns proveïdors que tracten dades en nom nostre (encarregats del
        tractament), amb contractes que els obliguen a protegir-les:
      </p>
      <ul>
        <li>
          <strong>Groq, Inc.</strong> (Estats Units): transcriu l&apos;àudio a text. Segons les seves condicions, no
          guarda l&apos;àudio de manera habitual, però en pot conservar registres fins a 30 dies per investigar errors
          o abusos.
        </li>
        <li>
          <strong>Vercel, Inc.</strong> (Estats Units): allotja la web i hi passen les peticions, inclòs l&apos;àudio
          que s&apos;envia a transcriure.
        </li>
        <li>
          <strong>Google</strong> (només si tries entrar amb el teu compte de Google): ens confirma qui ets.
        </li>
        <li>
          <strong>Supabase</strong>: guarda els comptes d&apos;usuari (correu, accés, pla i minuts). Els servidors són a la
          Unió Europea (Irlanda).
        </li>
      </ul>
      <p>També podríem haver de comunicar dades a les autoritats si una llei ens hi obliga.</p>

      <h2>4. Transferències fora de la Unió Europea</h2>
      <p>
        Groq i Vercel són als Estats Units, per tant algunes dades (l&apos;àudio i les dades tècniques de connexió)
        surten de l&apos;Espai Econòmic Europeu. Aquestes transferències estan protegides així:
      </p>
      <ul>
        <li>
          <strong>Groq</strong>: clàusules contractuals tipus aprovades per la Comissió Europea, incloses en el seu
          acord de tractament de dades.
        </li>
        <li>
          <strong>Vercel</strong>: està adherida al Marc de Privacitat de Dades UE-EUA (Data Privacy Framework), i el
          seu acord de tractament de dades també inclou clàusules contractuals tipus.
        </li>
      </ul>
      <p>
        Si en vols una còpia o més informació, escriu-nos a <Correu />.
      </p>

      <h2>5. Els teus drets</h2>
      <p>Pots demanar-nos en qualsevol moment:</p>
      <ul>
        <li>Accedir a les teves dades i saber què en fem.</li>
        <li>Rectificar-les si no són correctes.</li>
        <li>Suprimir-les.</li>
        <li>Oposar-te a un tractament o demanar que el limitem.</li>
        <li>Rebre-les en un format que es pugui llegir amb ordinador (portabilitat).</li>
        <li>Retirar el consentiment que ens hagis donat, sense que això afecti el que s&apos;hagi fet abans.</li>
      </ul>
      <p>
        Escriu-nos a <Correu /> indicant quin dret vols exercir. Et respondrem en el termini d&apos;un mes com a molt.
        Si creus que no hem tractat bé les teves dades, pots presentar una reclamació a l&apos;
        <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">
          Agència Espanyola de Protecció de Dades
        </a>
        .
      </p>

      <h2>6. Menors</h2>
      <p>
        Per crear un compte a Picalletra has de tenir com a mínim 14 anys. Si en tens menys, cal que ho facin els teus
        pares o tutors.
      </p>

      <h2>7. Seguretat</h2>
      <p>
        Les connexions amb Picalletra van xifrades (HTTPS) i només tenim accés a les dades imprescindibles per fer
        funcionar el servei. Com que el vídeo no surt del teu dispositiu, la part més sensible no passa mai pels
        nostres servidors.
      </p>

      <h2>8. Cookies</h2>
      <p>
        No fem servir cookies de publicitat ni d&apos;analítica. Tens tots els detalls a la{" "}
        <Link href="/cookies">política de cookies</Link>.
      </p>

      <h2>9. Canvis en aquesta política</h2>
      <p>
        Si canviem alguna cosa important (per exemple, quan arribin els pagaments), actualitzarem aquesta pàgina i la
        data de dalt, i si tens compte t&apos;ho farem saber.
      </p>
    </LegalPage>
  );
}
