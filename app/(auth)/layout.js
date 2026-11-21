import { Bubble, Logo } from "@/components/ui";

/**
 * Split layout for sign-in flows: form on the left, a filled-in answer
 * sheet on the right (hidden on small screens).
 */
export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(420px,0.9fr)]">
      <div className="flex flex-col bg-paper px-4 py-6 sm:px-10">
        <Logo />
        <main id="main" className="flex flex-1 items-center py-10">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
      </div>

      <aside aria-hidden className="relative hidden overflow-hidden bg-ink lg:block">
        <AnswerSheet />
      </aside>
    </div>
  );
}

const SHEET = [1, 3, 0, 2, 1, 1, 3, 0, 2, 0, 3, 1];

function AnswerSheet() {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-12">
      <div className="ruled w-full max-w-sm -rotate-3 rounded-[var(--radius-panel)] bg-card p-7 shadow-2xl">
        <div className="flex items-baseline justify-between border-b border-line pb-3">
          <p className="font-display text-lg font-semibold text-ink">Answer sheet</p>
          <p className="font-display text-2xl font-bold text-pen">11/12</p>
        </div>
        <ol className="mt-4 space-y-2.5">
          {SHEET.map((ans, i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="w-5 text-right text-xs font-semibold text-muted tabular">{i + 1}</span>
              {[0, 1, 2, 3].map((o) => (
                <Bubble
                  key={o}
                  size="sm"
                  letter={String.fromCharCode(65 + o)}
                  state={o === ans ? (i === 6 ? "wrong" : "filled") : i === 6 && o === 2 ? "missed" : "empty"}
                />
              ))}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
