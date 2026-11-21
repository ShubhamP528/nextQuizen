import { ForgotPasswordForm } from "@/components/marketing/AuthForms";

export const metadata = { title: "Reset your password", robots: { index: false, follow: true } };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-[30px] font-bold">Reset your password</h1>
      <p className="mt-1 mb-7 text-ink-2">Enter the email you signed up with and we&apos;ll send you a link to choose a new one.</p>
      <ForgotPasswordForm />
    </>
  );
}
