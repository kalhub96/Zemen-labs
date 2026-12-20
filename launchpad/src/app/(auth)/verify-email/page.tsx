import { Suspense } from "react";
import { VerifyEmail } from "@/components/auth/verify-email";

export const metadata = { title: "Verify email | Zemen Labs" };

export default function Page() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Email verification</h1>
      <Suspense>
        <VerifyEmail />
      </Suspense>
    </>
  );
}
