import type { Metadata } from "next";
import Link from "next/link";
import { Correu, Dada, LegalPage } from "@/components/legal/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Avís legal · Picalletra",
  description: "Qui hi ha darrere de Picalletra i com contactar-nos.",
};

export default function AvisLegal() {
  return (
    <LegalPage
      title="Avís legal"
      intro={
        <p className="m-0">
          En compliment de l&apos;article 10 de la Llei 34/2002, de serveis de la societat de la informació i de comerç
          electrònic (LSSI), aquestes són les dades del titular d&apos;aquesta web.
        </p>
      }
    >
      <h2>1. Titular</h2>
      <ul>
        <li>
          Nom: <Dada valor={LEGAL.titular} falta="nom i cognoms" />
        </li>
        <li>
          NIF: <Dada valor={LEGAL.nif} falta="NIF" />
        </li>
        <li>
          Adreça: <Dada valor={LEGAL.adreca} falta="adreça postal" />
        </li>
        <li>
          Correu electrònic: <Correu />
        </li>
        <li>Web: {LEGAL.web}</li>
      </ul>

      <h2>2. Què és aquesta web</h2>
      <p>
        Picalletra és una eina en línia per generar, editar i exportar subtítols en català per a vídeos. L&apos;ús de
        l&apos;eina es regeix per les <Link href="/condicions">condicions d&apos;ús</Link>, i el tractament de dades per
        la <Link href="/privacitat">política de privacitat</Link>.
      </p>

      <h2>3. Propietat intel·lectual i industrial</h2>
      <p>
        Els textos, el disseny, el logotip, la mascota, les il·lustracions i el codi d&apos;aquesta web són del titular
        o en té llicència d&apos;ús. No es poden reproduir, distribuir ni transformar sense permís, excepte per a ús
        personal i privat. El contingut que pugen els usuaris és seu.
      </p>

      <h2>4. Responsabilitat</h2>
      <p>
        Intentem que la informació de la web sigui correcta i estigui al dia, però no podem garantir que no hi hagi cap
        error. No ens fem responsables de l&apos;ús que es faci de la web en contra d&apos;aquestes condicions ni del
        contingut de les webs externes que hi enllacem.
      </p>

      <h2>5. Enllaços</h2>
      <p>
        Si vols enllaçar Picalletra des de la teva web, endavant! Només et demanem que no ho facis de manera que sembli
        que hi tenim una relació que no existeix.
      </p>

      <h2>6. Llei aplicable</h2>
      <p>Aquest avís legal es regeix per la llei espanyola.</p>
    </LegalPage>
  );
}
