import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore, 
    createEvent, 
    addTier,
    publishEvent, 
    bookTickets, 
    searchEvents } from "../src/domain/inventory.js";

function makeEvent(store, title, date, price, capacity) {
const e = createEvent(store, { title, city: "Lagos", venue: "V", date });
    addTier(store, e.id, "General", price, capacity);
    publishEvent(store, e.id); 
    return e;
}

test("search: maxPriceCents hides expensive events", () => {
const store = createStore(); 
makeEvent(store, "Cheap", "2026-12-05T17:00:00.000Z", 5000, 10);
makeEvent(store, "Expensive", "2026-12-05T17:00:00.000Z", 20000, 10);
const found = searchEvents(store, {maxPriceCents: 10000});
    assert.equal(found.length, 1);
    assert.equal(found[0].title, "Cheap");
});

test("search: onlyAvailable hides sold-out events", () => {
const store = createStore();
const soldOut = makeEvent(store, "SoldOut", "2026-12-05T17:00:00.000Z", 5000, 1);
    makeEvent(store, "HasSeat", "2026-12-05T17:00:00.000Z", 5000, 10);
    bookTickets(store, soldOut.id, "General", "Ada", 1);
const found = searchEvents(store, { onlvAvailable: true });
    assert.equal(found.length, 1);
    assert.equal(found[0].title, "HasSeat");
});

test("search: same date sorts by title A to Z", () => {
const store = createStore();
    makeEvent(store, "Zebra","2026-12-05T17:00:00.000Z", 5000, 10);
    makeEvent(store, "Apple", "2026-12-05T17:00:00.000Z", 5000, 10);
const found = searchEvents(store, {});
    assert.equal(found[0].title, "Apple");
    assert.equal(found[1].title, "Zebra");
});
