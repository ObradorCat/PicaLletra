import { Logo } from "./Logo";

/** Marc senzill per a les pàgines de compte. */
export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b-[3px] border-tinta px-4 py-3 lg:px-6">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
        <div className="pl-card p-6 sm:p-8">
          <h1 className="font-display text-3xl font-extrabold">{title}</h1>
          <div className="mt-5">{children}</div>
        </div>
      </main>
    </div>
  );
}
