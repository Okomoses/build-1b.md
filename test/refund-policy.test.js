import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateRefund } from "../src/domain/refundPolicy.js";
const DAY = 86400000, HOUR = 3600000;
const now = new Date("2026-01-01T00:00:00Z");
const at = (ms) => new Date(now.getTime() + ms);
test("refund boundaries", () => {
  assert.deepEqual(calculateRefund({ amountCents: 1001, startsAt: at(10 * DAY), now }), { percent: 100, refundCents: 1001 });
  assert.equal(calculateRefund({ amountCents: 1001, startsAt: at(7 * DAY), now }).percent, 100);
  assert.deepEqual(calculateRefund({ amountCents: 1001, startsAt: at(6 * DAY + 23 * HOUR), now }), { percent: 50, refundCents: 500 });
  assert.equal(calculateRefund({ amountCents: 1001, startsAt: at(3 * DAY), now }).percent, 50);
  assert.equal(calculateRefund({ amountCents: 1001, startsAt: at(2 * DAY), now }).percent, 50);
  assert.deepEqual(calculateRefund({ amountCents: 1001, startsAt: at(DAY + 23 * HOUR), now }), { percent: 0, refundCents: 0 });
  assert.equal(calculateRefund({ amountCents: 1001, startsAt: at(DAY), now }).percent, 0);
});
test("started event throws EVENT_STARTED", () => {
  assert.throws(() => calculateRefund({ amountCents: 100, startsAt: now, now }), (e) => e.code === "EVENT_STARTED");
  assert.throws(() => calculateRefund({ amountCents: 100, startsAt: at(-HOUR), now }), (e) => e.code === "EVENT_STARTED");
});
