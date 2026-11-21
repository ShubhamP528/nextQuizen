import { Button, Bubble, Logo } from "@/components/ui";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-paper px-4 py-6 sm:px-10">
      <Logo />
      <main id="main" className="flex flex-1 items-center">
        <div className="max-w-md">
          <div className="flex gap-2" aria-hidden>
            {["A", "B", "C", "D"].map((l) => (
              <Bubble key={l} letter={l} size="lg" />
            ))}
          </div>
          <h1 className="mt-6 text-[32px] font-bold">This page isn&apos;t on the sheet</h1>
          <p className="mt-2 text-ink-2">
            The link may be mistyped, or the quiz may have been deleted or made private.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button href="/dashboard">Go to dashboard</Button>
            <Button href="/explore" variant="secondary">Explore public quizzes</Button>
          </div>
        </div>
      </main>
    </div>
  );
}
