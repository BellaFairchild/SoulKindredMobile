export type AuthErrorContext = "login" | "signup" | "code" | "reset";

export type AuthErrorResult = {
  message: string;
  suggestEmailCode: boolean;
  alreadySignedIn: boolean;
};

export type EmailCodeFactor = {
  strategy: "email_code";
  emailAddressId: string;
};

export function extractClerkErrorCode(err: unknown): string | null {
  if (!err || typeof err !== "object") return null;
  const errors = (err as { errors?: unknown }).errors;
  if (!Array.isArray(errors) || errors.length === 0) return null;
  const first = errors[0];
  if (!first || typeof first !== "object") return null;
  const code = (first as { code?: unknown }).code;
  return typeof code === "string" && code.length > 0 ? code : null;
}

export function formatAuthError(
  err: unknown,
  fallback: string,
  context: AuthErrorContext
): AuthErrorResult {
  const code = extractClerkErrorCode(err);

  switch (code) {
    case "session_exists":
      return {
        message: "You’re already signed in. Returning to your sanctuary…",
        suggestEmailCode: false,
        alreadySignedIn: true,
      };
    case "strategy_for_user_invalid":
    case "form_password_not_set":
      return {
        message: "This account doesn’t use a password. Sign in with an email code instead.",
        suggestEmailCode: true,
        alreadySignedIn: false,
      };
    case "form_identifier_not_found":
    case "form_password_incorrect":
      // Return identical neutral message for both to avoid email enumeration on login.
      return {
        message: fallback,
        suggestEmailCode: false,
        alreadySignedIn: false,
      };
    case "form_identifier_exists":
      return {
        message:
          context === "signup"
            ? "An account with this email already exists. Try signing in (or use an email code) instead."
            : fallback,
        suggestEmailCode: context === "signup",
        alreadySignedIn: false,
      };
    case "form_password_pwned":
      return {
        message: "That password appeared in a known data breach. Please choose a different password.",
        suggestEmailCode: false,
        alreadySignedIn: false,
      };
    case "form_password_length_too_short":
      return {
        message: "Please choose a password that is at least 8 characters long.",
        suggestEmailCode: false,
        alreadySignedIn: false,
      };
    case "form_password_size_in_bytes_exceeded":
    case "form_password_not_strong_enough":
    case "form_password_no_uppercase":
    case "form_password_no_lowercase":
    case "form_password_no_number":
    case "form_password_no_special_char":
      return {
        message: "Please choose a stronger password (at least 8 characters, avoiding common phrases).",
        suggestEmailCode: false,
        alreadySignedIn: false,
      };
    case "form_param_format_invalid":
      return {
        message: "Please check that your email address is entered correctly.",
        suggestEmailCode: false,
        alreadySignedIn: false,
      };
    case "form_code_incorrect":
      return {
        message: "That code didn’t match. Double-check the 6-digit code or request a new one.",
        suggestEmailCode: false,
        alreadySignedIn: false,
      };
    case "verification_expired":
    case "verification_failed":
      return {
        message: "That verification code has expired. Request a new code and try again.",
        suggestEmailCode: false,
        alreadySignedIn: false,
      };
    case "captcha_invalid":
    case "captcha_missing_token":
      return {
        message: "Security check didn’t finish. Refresh and try again.",
        suggestEmailCode: false,
        alreadySignedIn: false,
      };
    case "too_many_requests":
      return {
        message: "Too many attempts right now. Wait a minute and try again.",
        suggestEmailCode: false,
        alreadySignedIn: false,
      };
    default:
      return {
        message: fallback,
        suggestEmailCode: false,
        alreadySignedIn: false,
      };
  }
}

export function findEmailCodeFactor(factors: unknown): EmailCodeFactor | null {
  if (!Array.isArray(factors)) return null;
  for (const item of factors) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as { strategy?: unknown; emailAddressId?: unknown };
    if (
      candidate.strategy === "email_code" &&
      typeof candidate.emailAddressId === "string" &&
      candidate.emailAddressId.length > 0
    ) {
      return {
        strategy: "email_code",
        emailAddressId: candidate.emailAddressId,
      };
    }
  }
  return null;
}
