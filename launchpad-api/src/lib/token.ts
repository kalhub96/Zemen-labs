import { createHash, randomBytes } from "node:crypto";

/** 256 bits of randomness. The raw token only ever lives in the cookie. */
export const newToken = () => randomBytes(32).toString("base64url");

/** The database stores only the SHA-256 of the token, so a leaked database cannot be replayed. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
