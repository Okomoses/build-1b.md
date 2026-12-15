
import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore, createEvent,  addTier, publishEvent, unpublishEvent } from "../src/domain/inventory.js";

test("unpublish: published -> draft, draft cannot unpublish, missing = NOT_FOUND", () => {
    const store = createStore();
    const ev = createEvent(store, { title: "Test", city: "PH", venue: "Hall", date: "2026-12-20"});
    addTier(store, ev.id, "General", 5000,  10);

// cannot unpublish draft
assert.throws(() => unpublishEvent(store, ev.id), (e) => e.message.includes("unpublished"));
publishEvent(store, ev.id);
assert.equal(ev.status, "published");
const back = unpublishEvent(store, ev.id);
assert.equal(back.status, "draft");
// missing event
assert.throws(() => unpublishEvent(store, "nope"), (e) => e.message.includes("not found"));
});