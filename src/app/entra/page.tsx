import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = { title: "Entra · Picalletra" };

export default function EntraPage() {
  return (
    <AuthShell title="Entra a Picalletra">
      <p className="mb-5 text-tinta/80">
        Amb el compte tens <strong>30 minuts de transcripció gratis cada mes</strong>, sense marca d&apos;aigua.
      </p>
      <LoginForm />
    </AuthShell>
  );
}
