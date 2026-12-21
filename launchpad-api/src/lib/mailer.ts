import nodemailer from "nodemailer";
import type { Config } from "../config.js";

export type Mail = { to: string; subject: string; text: string };
export type Mailer = { send: (m: Mail) => Promise<void> };

/** Sends through SMTP when SMTP_URL is set. Otherwise prints the email so you can copy the link in development. */
export function createMailer(cfg: Config): Mailer {
  if (cfg.MAILJET_API_KEY && cfg.MAILJET_SECRET_KEY) {
    const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(cfg.MAIL_FROM);
    const From = m ? { Name: m[1] || undefined, Email: m[2] } : { Email: cfg.MAIL_FROM.trim() };
    const auth = "Basic " + Buffer.from(`${cfg.MAILJET_API_KEY}:${cfg.MAILJET_SECRET_KEY}`).toString("base64");
    return {
      async send(mail) {
        const res = await fetch("https://api.mailjet.com/v3.1/send", {
          method: "POST",
          headers: { authorization: auth, "content-type": "application/json" },
          body: JSON.stringify({ Messages: [{ From, To: [{ Email: mail.to }], Subject: mail.subject, TextPart: mail.text }] }),
        });
        if (!res.ok) throw new Error(`Mailjet ${res.status}: ${(await res.text()).slice(0, 200)}`);
      },
    };
  }
  if (cfg.BREVO_API_KEY) {
    const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(cfg.MAIL_FROM);
    const sender = m ? { name: m[1] || undefined, email: m[2] } : { email: cfg.MAIL_FROM.trim() };
    return {
      async send(mail) {
        const res = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": cfg.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({ sender, to: [{ email: mail.to }], subject: mail.subject, textContent: mail.text }),
        });
        if (!res.ok) throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0, 200)}`);
      },
    };
  }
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
