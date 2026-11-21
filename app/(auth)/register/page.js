import { Suspense } from "react";
import { RegisterForm } from "@/components/marketing/AuthForms";

export const metadata = {
  title: "Create a free account",
  description: "Create a free Quizen account. Set up your school, college or company and run your first online test in minutes.",
  alternates: { canonical: "/register" },
};

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-[30px] font-bold">Create your account</h1>
      <p className="mt-1 mb-7 text-ink-2">
        Free for teachers, trainers and learners. You can set up or join an organization next.
      </p>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </>
  );
}
