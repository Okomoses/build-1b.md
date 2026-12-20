import { openDb } from "../src/db/connection.js";
import { createSqliteRepository } from "../src/repositories/sqlite.js";
import { createEventService } from "../src/services/eventService.js";
import { createBookingService } from "../src/services/bookingService.js";
import { createMockPaymentGateway } from "../src/lib/mockPaymentGateway.js";

const repo = createSqliteRepository(openDb(":memory:"));
const events = createEventService(repo);
const bookings = createBookingService(repo, createMockPaymentGateway());
const ev = await events.createEvent({ title: "Last Ticket", city: "Lagos", venue: "Hall", date: "2027-03-01" });
const tier = await events.addTier(ev.id, { name: "General", priceCents: 1000, capacity: 1 });
await events.publish(ev.id);

const results = await Promise.allSettled(
  Array.from({ length: 50 }, (_, i) =>
    bookings.createBooking("user_" + i, { eventId: ev.id, tierId: tier.id, quantity: 1 }))
);
const ok = results.filter((r) => r.status === "fulfilled").length;
const soldOut = results.filter((r) => r.status === "rejected" && r.reason.code === "SOLD_OUT").length;
const finalTier = await repo.getTier(tier.id);
console.log({ succeeded: ok, soldOut, other: 50 - ok - soldOut, seatsSold: finalTier.booked, capacity: finalTier.capacity });
