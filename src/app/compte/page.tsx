import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { AccountPanel } from "./AccountPanel";

export const metadata: Metadata = { title: "El meu compte · Picalletra" };

export default function ComptePage() {
  return (
    <AuthShell title="El meu compte">
      <AccountPanel />
    </AuthShell>
  );
}
