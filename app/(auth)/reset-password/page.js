import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/marketing/AuthForms";

export const metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="text-[30px] font-bold">Choose a new password</h1>
      <p className="mt-1 mb-7 text-ink-2">Saving it signs you out everywhere else.</p>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
