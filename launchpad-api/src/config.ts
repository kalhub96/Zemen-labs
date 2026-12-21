import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(4000),
  MONGODB_URI: z.string().min(1),
  MONGODB_DB: z.string().default("zemen"),
  PASSWORD_PEPPER: z.string().min(32, "PASSWORD_PEPPER must be at least 32 characters"),
  BOOTSTRAP_TOKEN: z.string().min(24, "BOOTSTRAP_TOKEN must be at least 24 characters"),
  WEB_ORIGIN: z.string().url().default("http://localhost:3000"),
  SESSION_IDLE_MINUTES: z.coerce.number().int().default(120),
  SESSION_ABSOLUTE_DAYS: z.coerce.number().int().default(7),
  // Leave SMTP_URL empty to print emails in the server log instead of sending them.
  SMTP_URL: z.string().default(""),
  // Brevo HTTP API key. Use this on hosts that block SMTP ports (Render free).
  BREVO_API_KEY: z.string().default(""),
  // Mailjet HTTP API (alternative to Brevo).
  MAILJET_API_KEY: z.string().default(""),
  MAILJET_SECRET_KEY: z.string().default(""),
  // Proxy hops in front of the API (Caddy = 1, Vercel rewrite + Render = 2).
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
  MAIL_FROM: z.string().default("Zemen Labs <no-reply@localhost>"),
});

export type Config = z.infer<typeof schema> & { cookieSecure: boolean; cookieName: string };

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment\n${msg}`);
  }
  const cookieSecure = parsed.data.NODE_ENV === "production";
  return { ...parsed.data, cookieSecure, cookieName: cookieSecure ? "__Host-sid" : "sid" };
}
