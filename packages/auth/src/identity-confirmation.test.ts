import { describe, expect, it } from "vitest";
import {
  confirmPasswordSession,
  hasRecentIdentityConfirmation,
  IDENTITY_CONFIRMATION_MS,
} from "./identity-confirmation.js";

function verifications() {
  const rows = new Map<string, { value: string; expiresAt: Date }>();
  return {
    rows,
    createVerificationValue: async (data: { identifier: string; value: string; expiresAt: Date }) =>
      void rows.set(data.identifier, { value: data.value, expiresAt: data.expiresAt }),
    findVerificationValue: async (identifier: string) => rows.get(identifier) ?? null,
  };
}

const session = { id: "session-1", userId: "user-1" };
const asked = { sessionId: session.id, userId: session.userId };

describe("a session the password has just opened", () => {
  it.each(["/sign-in/email", "/sign-up/email"])("stands as confirmed after %s", async (path) => {
    const adapter = verifications();
    expect(await confirmPasswordSession(adapter, session, path)).toBe(true);
    expect(await hasRecentIdentityConfirmation(adapter, asked)).toBe(true);
    const [proof] = [...adapter.rows.values()];
    expect(proof!.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(IDENTITY_CONFIRMATION_MS);
  });

  // None of these checked a password: a code, a link, a provider or a second factor.
  it.each([
    "/sign-in/email-otp",
    "/magic-link/verify",
    "/callback/:id",
    "/two-factor/verify-totp",
    "/sign-in/social",
    undefined,
  ])("is left unconfirmed after %s", async (path) => {
    const adapter = verifications();
    expect(await confirmPasswordSession(adapter, session, path)).toBe(false);
    expect(adapter.rows.size).toBe(0);
    expect(await hasRecentIdentityConfirmation(adapter, asked)).toBe(false);
  });

  it("confirms that session and that person only", async () => {
    const adapter = verifications();
    await confirmPasswordSession(adapter, session, "/sign-in/email");
    expect(await hasRecentIdentityConfirmation(adapter, { ...asked, sessionId: "other" })).toBe(
      false,
    );
    expect(await hasRecentIdentityConfirmation(adapter, { ...asked, userId: "user-2" })).toBe(
      false,
    );
  });

  it("stops counting once the few minutes are over", async () => {
    const adapter = verifications();
    await confirmPasswordSession(adapter, session, "/sign-in/email");
    for (const proof of adapter.rows.values()) proof.expiresAt = new Date(Date.now() - 1);
    expect(await hasRecentIdentityConfirmation(adapter, asked)).toBe(false);
  });
});
