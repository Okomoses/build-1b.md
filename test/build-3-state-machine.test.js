import test from "node:test";
import assert from "node:assert/strict";
import { canTransition, assertTransition } from "../src/domain/bookingStateMachine.js";

const ALLOWED = [
["pending", "paid"],
["pending", "cancelled"],
["paid", "checked_in"],
["paid", "refunded"],
["paid", "cancelled"],
];

const STATES = ["pending", "paid", "cancelled", "refunded", "checked_in"];
test("state machine: every allowed move passes", () => {
    for (const [from, to] of ALLOWED) {
        assert.equal(canTransition(from, to), true, `S${from} -> ${to}`);
        assertTransition(from, to); // should not throw
    }
});

test("state machine: every other move is illegal", () => {
    for (const from of STATES) {
    for (const to of STATES) {
const isAllowed = ALLOWED.some(([a, b]) => a === from && b === to);
    if (isAllowed) continue;
        assert.equal(canTransition(from, to), false, `${from} -> ${to}`);
    assert.throws(
        () => assertTransition(from, to),
        (e) => e.code === "INVALID_TRANSITION" 
        );
      }
    }
});


test("state machine: final states have no outgoing moves", () => {
    for (const from of ["cancelled", "refunded", "checked_in"]) {
        for (const to of STATES) {
            assert.equal(canTransition(from, to), false);
        }
    }
});