import { expect, test } from "vitest";
import {
  extractClerkErrorCode,
  findEmailCodeFactor,
  formatAuthError,
} from "../src/auth/clerkErrors";

test("extractClerkErrorCode reads first Clerk API error code safely", () => {
  expect(extractClerkErrorCode({ errors: [{ code: "strategy_for_user_invalid" }] })).toBe(
    "strategy_for_user_invalid"
  );
  expect(extractClerkErrorCode({ errors: [] })).toBeNull();
  expect(extractClerkErrorCode(new Error("boom"))).toBeNull();
  expect(extractClerkErrorCode(null)).toBeNull();
});

test("formatAuthError guides OAuth/passwordless accounts to email-code sign-in", () => {
  const result = formatAuthError(
    { errors: [{ code: "strategy_for_user_invalid", longMessage: "Password is not set" }] },
    "Fallback",
    "login"
  );
  expect(result.suggestEmailCode).toBe(true);
  expect(result.message).toMatch(/email code/i);
});

test("formatAuthError preserves anti-enumeration on login failures", () => {
  const notFound = formatAuthError(
    { errors: [{ code: "form_identifier_not_found" }] },
    "Couldn't sign in.",
    "login"
  );
  const wrongPassword = formatAuthError(
    { errors: [{ code: "form_password_incorrect" }] },
    "Couldn't sign in.",
    "login"
  );
  expect(notFound.message).toBe(wrongPassword.message);
  expect(notFound.suggestEmailCode).toBe(false);
});

test("formatAuthError surfaces safe actionable signup and verification errors", () => {
  expect(
    formatAuthError({ errors: [{ code: "form_identifier_exists" }] }, "Fallback", "signup").message
  ).toMatch(/already exists/i);

  expect(
    formatAuthError({ errors: [{ code: "form_password_pwned" }] }, "Fallback", "signup").message
  ).toMatch(/data breach/i);

  expect(
    formatAuthError({ errors: [{ code: "form_password_length_too_short" }] }, "Fallback", "signup")
      .message
  ).toMatch(/at least 8 characters/i);

  expect(
    formatAuthError({ errors: [{ code: "form_code_incorrect" }] }, "Fallback", "code").message
  ).toMatch(/code didn’t match|code didn't match/i);

  expect(
    formatAuthError({ errors: [{ code: "verification_expired" }] }, "Fallback", "code").message
  ).toMatch(/expired/i);

  expect(
    formatAuthError({ errors: [{ code: "too_many_requests" }] }, "Fallback", "login").message
  ).toMatch(/too many attempts/i);
});

test("formatAuthError never leaks unknown raw error text", () => {
  const result = formatAuthError(
    new Error("SQLSTATE internal secret token=abc123"),
    "Safe fallback message.",
    "login"
  );
  expect(result.message).toBe("Safe fallback message.");
  expect(result.message).not.toContain("secret");
  expect(result.suggestEmailCode).toBe(false);
});

test("findEmailCodeFactor returns matching emailAddressId from Clerk supportedFirstFactors", () => {
  const factors = [
    { strategy: "password" },
    { strategy: "email_code", emailAddressId: "idn_123", safeIdentifier: "a@b.com" },
  ];
  expect(findEmailCodeFactor(factors)).toEqual({
    strategy: "email_code",
    emailAddressId: "idn_123",
  });
  expect(findEmailCodeFactor([{ strategy: "password" }])).toBeNull();
  expect(findEmailCodeFactor(null)).toBeNull();
  expect(findEmailCodeFactor([{ strategy: "email_code" }])).toBeNull();
});
