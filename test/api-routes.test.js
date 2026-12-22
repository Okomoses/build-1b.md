process.env.TOKEN_SECRET = process.env.TOKEN_SECRET || "test-token-secret";
process.env.TICKET_SECRET = process.env.TICKET_SECRET || "test-ticket-secret";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/http/app.js";
import { createMemoryRepository } from "../src/repositories/memory.js";
import { createMockPaymentGateway } from "../src/lib/mockPaymentGateway.js";
import { createEventService } from "../src/services/eventService.js";
import { createBookingService } from "../src/services/bookingService.js";
import { createAuthService } from "../src/services/authService.js";

let server, base, token;
before(async () => {
  const repo = createMemoryRepository();
  server = createApp({
    eventService: createEventService(repo),
    bookingService: createBookingService(repo, createMockPaymentGateway()),
    authService: createAuthService(repo),
  });
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

async function call(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

test("api: every route responds", async () => {
  assert.equal((await call("GET", "/health")).status, 200);
  assert.equal((await call("GET", "/api/bookings")).status, 401);
  const reg = await call("POST", "/api/auth/signup", { email: "a@test.com", password: "password123", role: "organizer" });
  assert.equal(reg.status, 201);
  token = reg.data.token;
  const me = await call("GET", "/api/auth/me");
  assert.equal(me.status, 200);
  assert.equal(me.data.user.role, "organizer");

  const event = await call("POST", "/api/events", {
    title: "T", city: "Lagos", venue: "V", date: "2027-03-15",
  });
  assert.equal(event.status, 201);

  const tier = await call("POST", `/api/events/${event.data.id}/tiers`, {
    name: "General", priceCents: 5000, capacity: 10,
  });
  assert.equal(tier.status, 201);

  assert.equal((await call("POST", `/api/events/${event.data.id}/publish`)).status, 200);
  assert.equal((await call("POST", `/api/events/${event.data.id}/unpublish`)).status, 200);
  assert.equal((await call("POST", `/api/events/${event.data.id}/publish`)).status, 200);

  const list = await call("GET", "/api/events");
  assert.equal(list.status, 200);
  assert.equal(list.data.events.length, 1);
  assert.equal((await call("GET", `/api/events/${event.data.id}`)).status, 200);
  assert.equal((await call("GET", "/api/events/nope")).status, 404);

  const booking = await call("POST", "/api/bookings", {
    eventId: event.data.id, tierId: tier.data.id, quantity: 2,
  });
  assert.equal(booking.status, 201);
  const ref = booking.data.reference;

  const paid = await call("POST", `/api/bookings/${ref}/pay`, { paymentToken: "tok_ok" });
  assert.equal(paid.status, 200);
  assert.equal(paid.data.status, "paid");

  const got = await call("GET", `/api/bookings/${ref}`);
  assert.equal(got.status, 200);
  assert.equal(got.data.status, "paid");

  const mine = await call("GET", "/api/bookings");
  assert.equal(mine.data.bookings.length, 1);

  const second = await call("POST", "/api/bookings", {
    eventId: event.data.id, tierId: tier.data.id, quantity: 1,
  });
  const cancelled = await call("POST", `/api/bookings/${second.data.reference}/cancel`);
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.data.status, "cancelled");
});
