import { Suspense } from "react";
import { LoginForm } from "@/components/marketing/AuthForms";

export const metadata = {
  title: "Sign in",
  description: "Sign in to Quizen to take your assigned tests and see your results.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <>
      <h1 className="text-[30px] font-bold">Sign in</h1>
      <p className="mt-1 mb-7 text-ink-2">Pick up where you left off.</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
