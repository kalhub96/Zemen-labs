import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata = { title: "Forgot password | Zemen Labs" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Reset your password</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Enter your email and we will send you a link.</p>
      <ForgotForm />
    </>
  );
}
