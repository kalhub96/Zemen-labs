import { createHmac, pbkdf2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const pbkdf2Async = promisify(pbkdf2);

export const ITERATIONS = 600_000; // OWASP guidance for PBKDF2-HMAC-SHA256
const KEY_LENGTH = 32;
const SALT_LENGTH = 16;
const PREFIX = "pbkdf2_sha256";

/** HMAC-SHA256 with the server pepper. Also fixes the input length before PBKDF2. */
const prehash = (password: string, pepper: string) =>
  createHmac("sha256", pepper).update(password.normalize("NFKC")).digest("base64");

export async function hashPassword(password: string, pepper: string, iterations = ITERATIONS): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const key = await pbkdf2Async(prehash(password, pepper), salt, iterations, KEY_LENGTH, "sha256");
  return `${PREFIX}$${iterations}$${salt.toString("base64")}$${key.toString("base64")}`;
}

function parse(stored: string) {
  const [prefix, iter, salt, key] = stored.split("$");
  const iterations = Number(iter);
  if (prefix !== PREFIX || !Number.isInteger(iterations) || iterations < 1 || !salt || !key) return null;
  return { iterations, salt: Buffer.from(salt, "base64"), key: Buffer.from(key, "base64") };
}

/** Constant-time comparison of the derived keys. */
export async function verifyPassword(password: string, stored: string, pepper: string): Promise<boolean> {
  const p = parse(stored);
  if (!p) return false;
  const derived = await pbkdf2Async(prehash(password, pepper), p.salt, p.iterations, p.key.length, "sha256");
  return derived.length === p.key.length && timingSafeEqual(derived, p.key);
}

export function needsRehash(stored: string, iterations = ITERATIONS): boolean {
  const p = parse(stored);
  return !p || p.iterations < iterations;
}

/** Used when the email is unknown so the response time matches a real check. */
let dummy: Promise<string> | undefined;
export const dummyHash = (pepper: string) => (dummy ??= hashPassword(randomBytes(16).toString("hex"), pepper));
