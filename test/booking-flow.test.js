import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoryRepository } from "../src/repositories/memory.js";
import { createMockPaymentGateway } from "../src/lib/mockPaymentGateway.js";
import { createEventService } from "../src/services/eventService.js";
import { createBookingService } from "../src/services/bookingService.js";

test("booking: create then pay succeeds", async () => {
  const repo = createMemoryRepository();
  const events = createEventService(repo);
  const bookings = createBookingService(repo, createMockPaymentGateway());

  const event = await events.createEvent({
    title: "T", city: "Lagos", venue: "V",
    date: "2026-12-05T17:00:00.000Z",
  });
  const tier = await events.addTier(event.id, {
    name: "General", priceCents: 5000, capacity: 10,
  });
  await events.publish(event.id);

  const booking = await bookings.createBooking("user1", {
    eventId: event.id, tierId: tier.id, quantity: 2,
  });
  assert.equal(booking.status, "pending");
  assert.equal(booking.totalCents, 10000);

  const paid = await bookings.payBooking("user1", booking.reference, {
    paymentToken: "tok_ok",
  });
  assert.equal(paid.status, "paid");
  assert.ok(paid.chargeId);
});
