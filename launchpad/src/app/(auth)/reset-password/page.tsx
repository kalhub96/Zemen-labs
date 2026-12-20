import { Suspense } from "react";
import { ResetForm } from "@/components/auth/reset-form";

export const metadata = { title: "Choose a new password | Zemen Labs" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Choose a new password</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">This will sign you out of all devices.</p>
      <Suspense>
        <ResetForm />
      </Suspense>
    </>
  );
}
