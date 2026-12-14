import {test} from "node:test";
import assert from "node:assert/strict";
import { filterEvents, sortEvents } from "../src/domain/eventSearch.js";

const summeries = [
    { id: "1", title: "Lagos Tech Meetup", venue: "Hub", city: "Lagos", date: "2026-12-05T17:00:00:00.000Z", minPriceCents: 500000, availableSeats: 10},

    { id: "2", title: "Abuja Jazz Night", venue: "Arena", city: "Abuja", date: "2026-12-05T19:00:00:00.000Z", minPriceCents: 200000, availableSeats: 0},
];

test("search q is case-insensitive", () => {
    const out = filterEvents(summeries, {q: "Jazz"});
    assert.equal(out.length, 1);
    assert.equal(out[0].title, "Abuja Jazz Night");
});

test("city filter is case-insensitive", () => {
    const out = filterEvents(summeries, {city: "Lagos"});
    assert.equal(out.length, 1);
});

test("date-only to includes whole number", () => {
    const out = filterEvents(summeries, {from: "2026-12-05", to: "2026-12-05" });
    assert.equal(out.length, 2);
});

test("filter does not mutate original", () => {
    const before = JSON.stringify(summeries);
    filterEvents(summeries, {q: "Lagos"});
    sortEvents(summeries, "price");
    assert.equal(JSON.stringify(summeries), before);
});

test("bad date throws VALIDATION", () => {
    assert.throws(() => filterEvents(summeries, {from: "not a date"}), (e) => e.code === "VALIDATION");
});

test("unknown sortBy throws VALIDATION", () => {
    assert.throws(() => sortEvents(summeries, "nope"), (e) => e.code === "VALIDATION");
});