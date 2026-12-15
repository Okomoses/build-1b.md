import {test} from "node:test";
import assert from "node:assert/strict";
import {mergeSort} from "../src/domain/sorting.js";
test ("mergeSort is stable does not mutate", () => {
    const input = [
        {date: "2026-12-05", title: "B"},
        {date: "2026-12-05", title: "A"},
        {date: "2026-12-01", title: "C"},
    ];
    const original = [...input];
    const sorted = mergeSort(input, (a, b) => new Date(a.date) - new Date(b.date));
    assert.deepEqual(input, original);
    assert.notEqual(sorted, input);
    assert.equal(sorted[0].title, "C");
    assert.equal(sorted[1].title, "B");
    assert.equal(sorted[2].title, "A");
});

test("mergesort empty list", () => {
    assert.deepEqual(mergeSort([], () => 0), []);
});
