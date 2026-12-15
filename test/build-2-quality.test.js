import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore, createEvent, addTier,
publishEvent, bookTickets, cancelBooking,
joinWaitlist, listEventsSummaries } from "../src/domain/inventory.js";

test("reliability: publish missing event throws NOT_FOUND with code", () => {
    const store = createStore();
    assert.throws(() => publishEvent(store, "nope"), (e) => e.code === "NOT_FOUND");
});

test("reliability: quantity 0, 11, 1.5 all throw VALIDATION, state unchanged", () => {
    const store = createStore();
    const e = createEvent(store, { title: "T", city: "Lagos", venue: "V", date: "2026-12-05T17:00:00.000Z"});

    addTier(store, e.id, "General", 5000, 10);
    publishEvent(store, e.id);
        for (const q of [0, 11, 1.5, -1]) {
            assert.throws(() => bookTickets(store, e.id, "General", "Ada", q), (err) => err.code === "VALIDATION");
        }
    assert.equal(e.tiers.get("General").booked, 0);
    });

test("stability: cancel promotes FIFO, once each", () => {
  const store = createStore();
  const e = createEvent(store, { title: "T", city: "Lagos", venue: "V", date: "2026-12-05T17:00:00.000Z"});
    addTier(store, e.id, "General", 5000, 1);
    publishEvent(store, e.id);
  const firstBooking = bookTickets(store, e.id, "General", "Ada", 1 );
  joinWaitlist(store, e.id, "General", "Tunde", 1 );
  joinWaitlist(store, e.id, "General", "Chiamaka", 1);
  const firstCancel = cancelBooking(store, firstBooking.reference);
  assert.equal(firstCancel.promoted.buyerName, "Tunde" );
  const secondBooking = bookTickets(store, e.id, "General", "Tunde", 1);
  const secondConcel = cancelBooking(store, secondBooking.reference);
  assert.equal(secondConcel.promoted.buyerName, "Chiamaka");
  });

test("speed: ListEventsSummaries() with no arqs works, hides drafts", () => {
  const store = createStore();
  const draft = createEvent(store, { title: "Draft", city: "Lagos", venue: "V", date: "2026-12-05T17:00:00.000Z"});
  const pub = createEvent(store, { title: "Pub", city: "Lagos", venue: "V", date: "2026-12-05T17:00:00.000Z"});
  addTier(store, pub.id, "General", 5000, 5);
  publishEvent(store, pub.id);
  const summaries = listEventsSummaries(store);
assert.equal(summaries.length, 1);
assert.equal(summaries[0].title, "Pub");
});