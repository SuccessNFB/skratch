import { timingSafeEqual } from "node:crypto";
import { opsSecret } from "./config";

/**
 * Constant-time check of `Authorization: Bearer $OPS_SECRET` for the ops API
 * and job endpoints. When OPS_SECRET is unset, every call is refused: these
 * routes must never be open by default.
 */
export function authorizeOps(request: Request): { ok: true } | { ok: false; status: 401 | 503; error: string } {
  const secret = opsSecret();
  if (!secret) {
    return { ok: false, status: 503, error: "OPS_SECRET n'est pas configuré sur cette instance." };
  }
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const actualBuffer = Buffer.from(header);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    return { ok: false, status: 401, error: "Autorisation d'exploitation invalide." };
  }
  return { ok: true };
}
