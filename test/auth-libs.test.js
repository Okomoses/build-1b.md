import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../src/lib/password.js";
import { signToken, verifyToken } from "../src/lib/token.js";

const secret = "test-secret";

test("password hash verifies, wrong password fails, salt differs", async () => {
  const a = await hashPassword("correct horse");
  const b = await hashPassword("correct horse");
  assert.notEqual(a, b);
  assert.ok(!a.includes("correct horse"));
  assert.equal(await verifyPassword("correct horse", a), true);
  assert.equal(await verifyPassword("wrong", a), false);
  assert.equal(await verifyPassword("correct horse", "garbage"), false);
});

test("token round-trips payload", () => {
  const t = signToken({ sub: "usr_1", role: "attendee" }, { secret });
  const payload = verifyToken(t, { secret });
  assert.equal(payload.sub, "usr_1");
  assert.equal(payload.role, "attendee");
});

test("edited, expired, wrong-secret and alg-none tokens are UNAUTHENTICATED", () => {
  const t = signToken({ sub: "usr_1" }, { secret });
  const [h, , s] = t.split(".");
  const forgedBody = Buffer.from(JSON.stringify({ sub: "usr_2", exp: 9999999999 })).toString("base64url");
  const cases = [
    h + "." + forgedBody + "." + s,
    signToken({ sub: "usr_1" }, { secret, expiresInSec: -10 }),
    signToken({ sub: "usr_1" }, { secret: "other" }),
    Buffer.from(JSON.stringify({ alg: "none" })).toString("base64url") + "." + forgedBody + ".",
    "not-a-token",
    "",
  ];
  for (const bad of cases) {
    assert.throws(() => verifyToken(bad, { secret }), (e) => e.code === "UNAUTHENTICATED" && e.status === 401);
  }
});
