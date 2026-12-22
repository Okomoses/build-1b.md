process.env.TOKEN_SECRET = process.env.TOKEN_SECRET || "test-token-secret";
process.env.TICKET_SECRET = process.env.TICKET_SECRET || "test-ticket-secret";
﻿import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/http/app.js";
import { createMemoryRepository } from "../src/repositories/memory.js";
import { createMockPaymentGateway } from "../src/lib/mockPaymentGateway.js";
import { createEventService } from "../src/services/eventService.js";
import { createBookingService } from "../src/services/bookingService.js";
import { createAuthService } from "../src/services/authService.js";

let server, base;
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

async function call(method, path, body, token) {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}
const signup = async (email, role) =>
  (await call("POST", "/api/auth/signup", { email, password: "password123", role })).data.token;

test("authz: roles, ownership, cross-user bookings", async () => {
  const org = await signup("org@test.com", "organizer");
  const org2 = await signup("org2@test.com", "organizer");
  const att = await signup("att@test.com", "attendee");
  const att2 = await signup("att2@test.com", "attendee");
  const staff = await signup("staff@test.com", "staff");
  const draft = { title: "T", city: "Lagos", venue: "V", date: "2027-03-15" };

  assert.equal((await call("POST", "/api/events", draft)).status, 401);
  assert.equal((await call("POST", "/api/events", draft, att)).status, 403);
  assert.equal((await call("POST", "/api/events", draft, staff)).status, 403);
  assert.equal((await call("GET", "/api/bookings", null, "bad.token.here")).status, 401);
  assert.equal((await call("GET", "/api/auth/me", null, "bad.token.here")).status, 401);

  const event = await call("POST", "/api/events", draft, org);
  assert.equal(event.status, 201);
  const id = event.data.id;
  assert.equal((await call("POST", `/api/events/${id}/tiers`, { name: "G", priceCents: 5000, capacity: 10 }, org2)).status, 403);
  assert.equal((await call("POST", `/api/events/${id}/tiers`, { name: "G", priceCents: 5000, capacity: 10 }, att)).status, 403);
  const tier = await call("POST", `/api/events/${id}/tiers`, { name: "G", priceCents: 5000, capacity: 10 }, org);
  assert.equal(tier.status, 201);
  assert.equal((await call("POST", `/api/events/${id}/publish`, null, org2)).status, 403);
  assert.equal((await call("POST", `/api/events/${id}/publish`, null, org)).status, 200);
  assert.equal((await call("POST", `/api/events/${id}/unpublish`, null, org2)).status, 403);

  const booking = await call("POST", "/api/bookings", { eventId: id, tierId: tier.data.id, quantity: 1 }, att);
  assert.equal(booking.status, 201);
  const ref = booking.data.reference;
  assert.equal((await call("GET", `/api/bookings/${ref}`, null, att2)).status, 403);
  assert.equal((await call("POST", `/api/bookings/${ref}/pay`, { paymentToken: "tok_ok" }, att2)).status, 403);
  assert.equal((await call("POST", `/api/bookings/${ref}/cancel`, null, att2)).status, 403);
  assert.equal((await call("GET", "/api/bookings", null, att2)).data.bookings.length, 0);
  assert.equal((await call("GET", `/api/bookings/${ref}`, null, att)).status, 200);
});
