import test from "node:test";
import assert from "node:assert/strict";
import { Router } from "../src/http/router.js";

test("router :params works", () => {
const r = new Router(); 
r.get("/events/:id", () => {});
const m = r.match("GET", "/events/123");
assert.equal(m.params.id, "123");
});

test("router exact still works", () => {
const r = new Router();
r.get("/health", () => {});
const m = r.match("GET", "/health");
assert.ok(m);
assert.equal(r.match("GET", "/nope"), null);
    }
);