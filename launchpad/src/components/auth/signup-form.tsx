"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api, ApiError, TENANT } from "@/lib/api";
import { FormError, PasswordField, TextField } from "./auth-fields";

type Errors = { name?: string; email?: string; password?: string };

export function SignUpForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Errors = {};
    if (name.trim().length < 2) found.name = "Enter your full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = "Enter a valid email address";
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      found.password = "At least 8 characters with a letter and a number";
    }
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await api("/auth/register", { body: { tenant: TENANT, name: name.trim(), email: email.trim(), password } });
      router.replace("/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.details?.length) {
        const server: Errors = {};
        for (const d of err.details) if (d.path in { name: 1, email: 1, password: 1 }) server[d.path as keyof Errors] ??= d.message;
        setErrors(server);
      } else {
        setFormError(err instanceof ApiError ? err.message : "Something went wrong");
      }
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField label="Full name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
      <TextField label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password}
        hint="At least 8 characters with a letter and a number"
      />
      <FormError message={formError} />
      <Button type="submit" variant="primary" disabled={busy} className="h-10 w-full">
        {busy ? "Creating account" : "Create account"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/signin" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
