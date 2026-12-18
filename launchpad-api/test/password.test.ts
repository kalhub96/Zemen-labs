import { describe, expect, it } from "vitest";
import { hashPassword, needsRehash, verifyPassword } from "../src/lib/password.js";
import { hashToken, newToken } from "../src/lib/token.js";

const PEPPER = "p".repeat(40);
const FAST = 1000; // low iterations keep unit tests quick

describe("password hashing", () => {
  it("accepts the right password and rejects wrong ones", async () => {
    const h = await hashPassword("Correct horse 9", PEPPER, FAST);
    expect(await verifyPassword("Correct horse 9", h, PEPPER)).toBe(true);
    expect(await verifyPassword("Correct horse 8", h, PEPPER)).toBe(false);
    expect(await verifyPassword("", h, PEPPER)).toBe(false);
  });
  it("uses a different salt each time", async () => {
    const [a, b] = await Promise.all([hashPassword("same", PEPPER, FAST), hashPassword("same", PEPPER, FAST)]);
    expect(a).not.toBe(b);
  });
  it("fails with a different pepper", async () => {
    const h = await hashPassword("secret123", PEPPER, FAST);
    expect(await verifyPassword("secret123", h, "q".repeat(40))).toBe(false);
  });
  it("rejects malformed stored hashes", async () => {
    for (const bad of ["", "abc", "pbkdf2_sha256$x$y$z", "md5$1$a$b"]) {
      expect(await verifyPassword("x", bad, PEPPER)).toBe(false);
    }
  });
  it("treats unicode forms as equal", async () => {
    const h = await hashPassword("caf\u00e9123", PEPPER, FAST);
    expect(await verifyPassword("cafe\u0301123", h, PEPPER)).toBe(true);
  });
  it("flags weak hashes for upgrade", async () => {
    expect(needsRehash(await hashPassword("x", PEPPER, FAST))).toBe(true);
    expect(needsRehash("garbage")).toBe(true);
  });
});

describe("tokens", () => {
  it("are unique and hashed deterministically", () => {
    const a = newToken();
    expect(a).not.toBe(newToken());
    expect(a.length).toBeGreaterThanOrEqual(43);
    expect(hashToken(a)).toBe(hashToken(a));
    expect(hashToken(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(a)).not.toBe(a);
  });
});
