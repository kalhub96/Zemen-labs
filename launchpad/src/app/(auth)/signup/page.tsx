import { SignUpForm } from "@/components/auth/signup-form";

export const metadata = { title: "Create account | Zemen Labs" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Join the club and start your roadmap.</p>
      <SignUpForm />
    </>
  );
}
