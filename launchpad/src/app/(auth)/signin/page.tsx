import { Suspense } from "react";
import { SignInForm } from "@/components/auth/signin-form";

export const metadata = { title: "Sign in | Zemen Labs" };

export default function SignInPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Sign in to continue learning.</p>
      <Suspense>
        <SignInForm />
      </Suspense>
    </>
  );
}
