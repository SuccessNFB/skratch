/**
 * Removes credentials from messages written to ops logs and alerts. The goal
 * is to make captured logs safe to keep in the database and send to a chat
 * webhook; it is not a substitute for not logging secrets in the first place.
 */
export function redactSensitive(input: string): string {
  let text = input;
  // Database URLs: keep the scheme and host, hide the password.
  text = text.replace(/(postgres(?:ql)?:\/\/)([^:@/\s]+):([^@/\s]+)@/gi, "$1$2:***@");
  // Authorization headers and common secret-bearing query parameters.
  text = text.replace(/\b(Bearer\s+)[A-Za-z0-9._~+/=-]{6,}/gi, "$1[redacted]");
  text = text.replace(/([?&](?:secret|token|key|api_key|access_token)=)[^&\s]+/gi, "$1[redacted]");
  text = text.replace(
    /\b(password|passwd|secret|token|api[_-]?key|authorization|x-tick-secret|x-setup-token|webhook[_-]?secret)(\s*[:=]\s*)[^\s,;]+/gi,
    "$1$2[redacted]",
  );
  // Well-known key prefixes (Resend, OpenAI/Stripe-like, GitHub, Slack).
  text = text.replace(/\b(?:re_|sk-|pk_live_|ghp_|github_pat_|xox[baprs]-|whsec_)[A-Za-z0-9._-]{8,}/g, "[redacted]");
  return text;
}

/** Short, single-purpose text for a log line or an alert message. */
export function truncateText(input: string, max = 2000): string {
  const clean = input.replace(/\s+$/g, "");
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}
