import nodemailer from "nodemailer";
import type { Config } from "../config.js";

export type Mail = { to: string; subject: string; text: string };
export type Mailer = { send: (m: Mail) => Promise<void> };

/** Sends through SMTP when SMTP_URL is set. Otherwise prints the email so you can copy the link in development. */
export function createMailer(cfg: Config): Mailer {
  if (!cfg.SMTP_URL) {
    if (cfg.NODE_ENV === "production") console.warn("SMTP_URL is empty: emails are printed to the log, not sent.");
    return {
      async send(m) {
        if (cfg.NODE_ENV !== "test") console.log(`\n--- email to ${m.to} ---\n${m.subject}\n\n${m.text}\n---\n`);
      },
    };
  }
  const transport = nodemailer.createTransport(cfg.SMTP_URL);
  return { send: async (m) => void (await transport.sendMail({ from: cfg.MAIL_FROM, ...m })) };
}
