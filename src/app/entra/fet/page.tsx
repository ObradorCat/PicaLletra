import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { LoginDone } from "./LoginDone";

export const metadata: Metadata = { title: "Entrant… · Picalletra" };

export default function LoginDonePage() {
  return (
    <AuthShell title="Entrant…">
      <LoginDone />
    </AuthShell>
  );
}
