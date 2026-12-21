import type { Metadata } from "next";
import Link from "next/link";
import { Correu, Dada, LegalPage } from "@/components/legal/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Condicions d'ús · Picalletra",
  description: "Les normes per fer servir Picalletra: què pots fer, què és teu i què ens comprometem a fer nosaltres.",
};

export default function Condicions() {
  return (
    <LegalPage
      title="Condicions d'ús"
      intro={
        <p className="m-0">
          Aquestes condicions expliquen com pots fer servir Picalletra. Fent-la servir, les acceptes. Les hem escrit
          tan clares com hem sabut: si alguna cosa no s&apos;entén, pregunta-ho a <Correu />.
        </p>
      }
    >
      <h2>1. Qui som</h2>
      <p>
        Picalletra és una eina web per posar subtítols en català als vídeos. La gestiona{" "}
        <Dada valor={LEGAL.titular} falta="nom i cognoms" />, amb NIF <Dada valor={LEGAL.nif} falta="NIF" />. Tens totes
        les dades a l&apos;<Link href="/avis-legal">avís legal</Link>.
      </p>

      <h2>2. Qui pot fer-la servir</h2>
      <p>
        Pots obrir l&apos;editor i importar o escriure subtítols sense registrar-te. Per transcriure vídeos cal un compte:
        has de tenir com a mínim 14 anys i donar un correu que sigui teu. Ets responsable de mantenir segur l&apos;accés
        al teu correu, perquè és el que fem servir per deixar-te entrar.
      </p>

      <h2>3. Versió gratuïta i límits</h2>
      <p>
        La versió gratuïta no posa marca d&apos;aigua. Té uns límits d&apos;ús (per exemple, un nombre de minuts de
        transcripció) que t&apos;indicarem a la mateixa web. Podem ajustar aquests límits per mantenir el servei
        sostenible, i t&apos;ho farem saber.
      </p>

      <h2>4. Versió Premium</h2>
      <p>
        Quan estigui disponible, la versió Premium serà una subscripció de pagament amb més minuts i funcions. La podràs
        cancel·lar quan vulguis i continuarà activa fins al final del període que ja hagis pagat.
      </p>
      <p>
        La venda la fa <strong>Paddle</strong> (Paddle.com Market Ltd), que actua com a venedor («merchant of
        record»): és qui et cobra, t&apos;emet la factura, aplica els impostos i gestiona els reemborsaments. Per això,
        en comprar el Premium també acceptes les{" "}
        <a href="https://www.paddle.com/legal/buyer-terms" target="_blank" rel="noopener noreferrer">
          condicions de compra de Paddle
        </a>
        . El preu i el que inclou cada pla es mostraran clarament abans de pagar.
      </p>

      <h2>5. El teu contingut és teu</h2>
      <p>
        Els vídeos, l&apos;àudio i els subtítols que hi facis són teus. No n&apos;adquirim cap dret: només tractem
        l&apos;àudio per transcriure&apos;l mentre fas servir l&apos;eina, tal com expliquem a la{" "}
        <Link href="/privacitat">política de privacitat</Link>.
      </p>
      <p>
        Has de tenir dret a fer servir el contingut que hi puges. No pots fer servir Picalletra amb contingut que
        infringeixi drets d&apos;altres persones (drets d&apos;autor, imatge, intimitat) ni amb contingut il·legal.
      </p>

      <h2>6. Què no pots fer</h2>
      <ul>
        <li>Fer servir l&apos;eina per a activitats il·legals o per fer mal a altres persones.</li>
        <li>Intentar saltar-te els límits d&apos;ús, fer servir l&apos;eina de manera automatitzada o massiva sense permís, o sobrecarregar-la.</li>
        <li>Intentar accedir a parts del servei o a dades a les quals no tens accés.</li>
        <li>Copiar, revendre o fer-te passar per Picalletra.</li>
      </ul>
      <p>Si no ho compleixes, podem suspendre o tancar el teu compte.</p>

      <h2>7. La transcripció és automàtica</h2>
      <p>
        Els subtítols els genera una intel·ligència artificial i poden tenir errors, sobretot amb noms propis, soroll o
        paraules poc habituals. Per això pots corregir-los. Revisa&apos;ls abans de publicar el vídeo: el que publiques
        és responsabilitat teva.
      </p>

      <h2>8. Què és nostre</h2>
      <p>
        La marca Picalletra, el logotip, la mascota, el disseny i el codi de la web són nostres o en tenim llicència.
        No els pots copiar ni fer-los servir sense permís. Els estils de subtítols els pots fer servir lliurement als
        teus vídeos.
      </p>

      <h2>9. Disponibilitat i responsabilitat</h2>
      <p>
        Fem tot el que podem perquè Picalletra funcioni bé, però no podem garantir que estigui sempre disponible ni
        lliure d&apos;errors. Et recomanem guardar una còpia dels teus vídeos originals.
      </p>
      <p>
        En la mesura que ho permeti la llei, no responem dels danys indirectes derivats de fer servir l&apos;eina (per
        exemple, la pèrdua d&apos;un projecte o un error de transcripció que no hagis corregit). Res d&apos;aquestes
        condicions limita els drets que la llei et reconeix com a persona consumidora, ni la nostra responsabilitat en
        casos de dol o negligència greu.
      </p>

      <h2>10. Donar-te de baixa</h2>
      <p>
        Pots deixar de fer servir Picalletra quan vulguis i demanar que esborrem el teu compte escrivint a{" "}
        <Correu />. Si tens el Premium, recorda cancel·lar-lo primer.
      </p>

      <h2>11. Canvis</h2>
      <p>
        Podem actualitzar aquestes condicions, per exemple quan afegim funcions noves. Si el canvi és important i tens
        compte, t&apos;ho direm abans que entri en vigor.
      </p>

      <h2>12. Llei aplicable</h2>
      <p>
        Aquestes condicions es regeixen per la llei espanyola. Si hi ha un conflicte i ets consumidor, el poden resoldre
        els jutjats del teu domicili. També pots fer servir la plataforma europea de resolució de litigis en línia o
        adreçar-te a l&apos;Agència Catalana del Consum.
      </p>
    </LegalPage>
  );
}
