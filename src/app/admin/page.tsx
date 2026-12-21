import type { Metadata } from "next";
import { AdminPanel } from "./AdminPanel";

export const metadata: Metadata = {
  title: "Panell d'admin · Picalletra",
  robots: { index: false, follow: false },
};

/** Panell d'administració. L'accés es comprova al servidor a cada petició de /api/admin/*. */
export default function AdminPage() {
  return <AdminPanel />;
}
