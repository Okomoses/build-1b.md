import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoryRepository } from "../src/repositories/memory.js";
import { createMockPaymentGateway } from "../src/lib/mockPaymentGateway.js";
import { createClock } from "../src/lib/clock.js";
import { createBookingService } from "../src/services/bookingService.js";
import { createWaitlistService } from "../src/services/waitlistService.js";
import { createSeatService } from "../src/services/seatService.js";
import { createMaintenance } from "../src/jobs/maintenance.js";

const DAY = 86400000, MIN = 60000;
async function setup({ daysAhead = 10, capacity = 1 } = {}) {
  const repo = createMemoryRepository();
  const clock = createClock(Date.parse("2026-01-01T00:00:00Z"));
  const gateway = createMockPaymentGateway();
  const waitlist = createWaitlistService(repo, { clock, offerMs: 5 * MIN, holdMs: 10 * MIN });
  const bookings = createBookingService(repo, gateway, { clock, holdMs: 10 * MIN, seatService: createSeatService(repo, waitlist) });
  const maintenance = createMaintenance({ repo, bookingService: bookings, waitlistService: waitlist, clock });
  await repo.insertEvent({ id: "ev1", title: "Fest", city: "Lagos", venue: "Hall", date: new Date(clock.nowMs() + daysAhead * DAY).toISOString(), status: "published", organizerId: "org", createdAt: clock.now().toISOString() });
  await repo.insertTier({ id: "tier1", eventId: "ev1", name: "GA", priceCents: 1001, capacity, booked: 0 });
  const book = async (user) => bookings.createBooking(user, { eventId: "ev1", tierId: "tier1", quantity: 1 });
  const pay = async (user, b) => bookings.payBooking(user, b.reference, { paymentToken: "tok_ok" });
  return { repo, clock, gateway, waitlist, bookings, maintenance, book, pay };
}

test("cancel paid booking refunds by policy and releases once", async () => {
  for (const [days, percent, refundCents, status] of [[10, 100, 1001, "refunded"], [3, 50, 500, "refunded"], [1, 0, 0, "cancelled"]]) {
    const s = await setup({ daysAhead: days });
    const b = await s.pay("u1", await s.book("u1"));
    const preview = await s.bookings.previewCancel("u1", b.reference);
    assert.equal(preview.percent, percent);
    assert.equal(preview.refundCents, refundCents);
    const done = await s.bookings.cancelBooking("u1", b.reference);
    assert.equal(done.status, status);
    assert.equal(done.refundCents, refundCents);
    assert.equal((await s.repo.getTier("tier1")).booked, 0);
    assert.equal(s.gateway.refunds.length, refundCents > 0 ? 1 : 0);
    await assert.rejects(() => s.bookings.cancelBooking("u1", b.reference), (e) => e.code === "INVALID_STATE");
    assert.equal((await s.repo.getTier("tier1")).booked, 0);
  }
});

test("unpaid hold expires, releases seat, late pay is BOOKING_EXPIRED, paid unaffected", async () => {
  const s = await setup({ capacity: 2 });
  const pending = await s.book("u1");
  const paid = await s.pay("u2", await s.book("u2"));
  s.clock.advance(11 * MIN);
  assert.deepEqual(await s.maintenance.runOnce(), { expiredBookings: 1, expiredOffers: 0 });
  assert.equal((await s.repo.getBookingByReference(pending.reference)).status, "cancelled");
  assert.equal((await s.repo.getBookingByReference(paid.reference)).status, "paid");
  assert.equal((await s.repo.getTier("tier1")).booked, 1);
  await assert.rejects(() => s.bookings.payBooking("u1", pending.reference, { paymentToken: "tok_ok" }), (e) => e.code === "INVALID_STATE");
  const s2 = await setup();
  const late = await s2.book("u1");
  s2.clock.advance(11 * MIN);
  await assert.rejects(() => s2.bookings.payBooking("u1", late.reference, { paymentToken: "tok_ok" }), (e) => e.code === "BOOKING_EXPIRED");
  assert.equal((await s2.repo.getTier("tier1")).booked, 0);
});

test("waitlist join rules", async () => {
  const s = await setup();
  await assert.rejects(() => s.waitlist.join("u1", { tierId: "tier1" }), (e) => e.code === "NOT_SOLD_OUT");
  await s.pay("owner", await s.book("owner"));
  const entry = await s.waitlist.join("u1", { tierId: "tier1" });
  assert.equal(entry.status, "waiting");
  await assert.rejects(() => s.waitlist.join("u1", { tierId: "tier1" }), (e) => e.code === "ALREADY_ON_WAITLIST");
});

test("freed seat offered in order, expiry passes to next, expired accept rejected", async () => {
  const s = await setup();
  const owner = await s.pay("owner", await s.book("owner"));
  const a = await s.waitlist.join("A", { tierId: "tier1" }); s.clock.advance(1000);
  const b = await s.waitlist.join("B", { tierId: "tier1" }); s.clock.advance(1000);
  const c = await s.waitlist.join("C", { tierId: "tier1" });
  await s.bookings.cancelBooking("owner", owner.reference);
  assert.equal((await s.repo.getWaitlist(a.id)).status, "offered");
  assert.equal((await s.repo.getWaitlist(b.id)).status, "waiting");
  assert.equal((await s.repo.getWaitlist(c.id)).status, "waiting");
  assert.equal((await s.repo.getTier("tier1")).booked, 1);
  s.clock.advance(6 * MIN);
  await assert.rejects(() => s.waitlist.accept("A", a.id), (e) => e.code === "OFFER_EXPIRED");
  assert.equal((await s.repo.getWaitlist(a.id)).status, "expired");
  assert.equal((await s.repo.getWaitlist(b.id)).status, "offered");
  assert.equal((await s.repo.getTier("tier1")).booked, 1);
  const booking = await s.waitlist.accept("B", b.id);
  assert.equal(booking.status, "pending");
  assert.equal(booking.userId, "B");
  assert.equal((await s.repo.getTier("tier1")).booked, 1);
});
