import { createHmac, timingSafeEqual } from "node:crypto";
import { AppError } from "./errors.js";

const unauthenticated = () => new AppError(401, "UNAUTHENTICATED", "Invalid or expired token");
const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
const sign = (data, secret) => createHmac("sha256", secret).update(data).digest("base64url");

function requireSecret(secret) {
  const s = secret || process.env.TOKEN_SECRET;
  if (!s) throw new Error("TOKEN_SECRET environment variable is required");
  return s;
}

export function signToken(payload, { secret, expiresInSec = 60 * 60 * 24, now = Date.now() } = {}) {
  const iat = Math.floor(now / 1000);
  const header = b64({ alg: "HS256", typ: "JWT" });
  const body = b64({ ...payload, iat, exp: iat + expiresInSec });
  return header + "." + body + "." + sign(header + "." + body, requireSecret(secret));
}

export function verifyToken(token, { secret, now = Date.now() } = {}) {
  try {
    const [header, body, signature] = String(token).split(".");
    if (!header || !body || !signature) throw unauthenticated();
    const head = JSON.parse(Buffer.from(header, "base64url").toString("utf8"));
    if (head.alg !== "HS256") throw unauthenticated();
    const expected = Buffer.from(sign(header + "." + body, requireSecret(secret)));
    const actual = Buffer.from(signature);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw unauthenticated();
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload.exp || payload.exp <= Math.floor(now / 1000)) throw unauthenticated();
    return payload;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw unauthenticated();
  }
}
