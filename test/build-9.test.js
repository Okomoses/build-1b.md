process.env.TOKEN_SECRET = process.env.TOKEN_SECRET || "test-token-secret";
process.env.TICKET_SECRET = process.env.TICKET_SECRET || "test-ticket-secret";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoryRepository } from "../src/repositories/memory.js";
import { createCheckinService } from "../src/services/checkinService.js";
import { signTicketToken, verifyTicketToken } from "../src/lib/ticketToken.js";
import { signToken } from "../src/lib/token.js";
import { createApp } from "../src/http/app.js";
import { createRateLimiter } from "../src/lib/rateLimit.js";

const secret = "test-ticket-secret";
async function setup(status = "paid") {
  const repo = createMemoryRepository();
  await repo.insertTier({ id: "tier1", eventId: "ev1", name: "GA", priceCents: 1000, capacity: 10, booked: 1 });
  await repo.insertBooking({ id: "b1", reference: "REF1", userId: "u1", tierId: "tier1", quantity: 2, totalCents: 2000, status, createdAt: "2026-01-01T00:00:00Z" });
  return { repo, checkin: createCheckinService(repo, { secret }), code: signTicketToken("REF1", { secret }) };
}

test("ticket token holds only reference and issued-at", () => {
  const payload = verifyTicketToken(signTicketToken("REF1", { secret }), { secret });
  assert.deepEqual(Object.keys(payload).sort(), ["iat", "ref"]);
});

test("valid code checks in once, duplicate shows first time", async () => {
  const { repo, checkin, code } = await setup();
  const done = await checkin.checkIn({ code, eventId: "ev1" });
  assert.equal(done.status, "checked_in");
  assert.ok(done.checkedInAt);
  await assert.rejects(() => checkin.checkIn({ code, eventId: "ev1" }),
    (e) => e.code === "DUPLICATE_CHECKIN" && e.checkedInAt === done.checkedInAt);
  assert.equal((await repo.getBookingByReference("REF1")).status, "checked_in");
});

test("forged, edited and wrong-secret codes are INVALID_TICKET", async () => {
  const { checkin, code } = await setup();
  const edited = code.slice(0, -2) + (code.endsWith("aa") ? "bb" : "aa");
  for (const bad of ["made-up", edited, signTicketToken("REF1", { secret: "other-secret" }), signTicketToken("NOPE", { secret })]) {
    await assert.rejects(() => checkin.checkIn({ code: bad, eventId: "ev1" }), (e) => e.code === "INVALID_TICKET");
  }
});

test("wrong event and cancelled/refunded bookings are rejected", async () => {
  const { checkin, code } = await setup();
  await assert.rejects(() => checkin.checkIn({ code, eventId: "ev2" }), (e) => e.code === "WRONG_EVENT");
  for (const status of ["cancelled", "refunded", "pending"]) {
    const s = await setup(status);
    await assert.rejects(() => s.checkin.checkIn({ code: s.code, eventId: "ev1" }), (e) => e.code === "BOOKING_NOT_PAID");
  }
});

test("two simultaneous scans: exactly one admitted", async () => {
  const { checkin, code } = await setup();
  const results = await Promise.allSettled([
    checkin.checkIn({ code, eventId: "ev1" }),
    checkin.checkIn({ code, eventId: "ev1" }),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(results.filter((r) => r.status === "rejected" && r.reason.code === "DUPLICATE_CHECKIN").length, 1);
});

test("rate limiter blocks after max in window", () => {
  let t = 0;
  const limiter = createRateLimiter({ windowMs: 1000, max: 2, now: () => t });
  assert.equal(limiter.allow("ip"), true);
  assert.equal(limiter.allow("ip"), true);
  assert.equal(limiter.allow("ip"), false);
  t = 1001;
  assert.equal(limiter.allow("ip"), true);
});

test("HTTP: attendee check-in is FORBIDDEN, staff succeeds, headers present", async () => {
  const { repo, checkin, code } = await setup();
  const app = createApp({ checkinService: checkin });
  await new Promise((r) => app.listen(0, r));
  const base = "http://127.0.0.1:" + app.address().port;
  try {
    const post = (role) => fetch(base + "/api/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + signToken({ sub: "x", role }) },
      body: JSON.stringify({ code, eventId: "ev1" }),
    });
    const attendee = await post("attendee");
    assert.equal(attendee.status, 403);
    assert.equal((await attendee.json()).error.code, "FORBIDDEN");
    const staff = await post("staff");
    assert.equal(staff.status, 200);
    assert.match(staff.headers.get("content-security-policy"), /script-src 'self'/);
    assert.equal(staff.headers.get("x-content-type-options"), "nosniff");
    assert.equal(staff.headers.get("referrer-policy"), "no-referrer");
  } finally { app.close(); }
});
