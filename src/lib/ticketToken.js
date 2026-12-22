import { createHmac, timingSafeEqual } from "node:crypto";
import { AppError } from "./errors.js";

const invalid = () => new AppError(400, "INVALID_TICKET", "Ticket code is invalid");
function requireSecret(secret) {
  const s = secret || process.env.TICKET_SECRET;
  if (!s) throw new Error("TICKET_SECRET environment variable is required");
  if (s === process.env.TOKEN_SECRET) throw new Error("TICKET_SECRET must differ from TOKEN_SECRET");
  return s;
}
const sign = (data, secret) => createHmac("sha256", secret).update(data).digest("base64url");

export function signTicketToken(reference, { secret, now = Date.now() } = {}) {
  const payload = Buffer.from(JSON.stringify({ ref: reference, iat: Math.floor(now / 1000) })).toString("base64url");
  return payload + "." + sign(payload, requireSecret(secret));
}

export function verifyTicketToken(code, { secret } = {}) {
  try {
    const [payload, signature] = String(code).trim().split(".");
    if (!payload || !signature) throw invalid();
    const expected = Buffer.from(sign(payload, requireSecret(secret)));
    const actual = Buffer.from(signature);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw invalid();
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.ref || typeof data.ref !== "string") throw invalid();
    return data;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw invalid();
  }
}
