import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import {Router} from "./router.js";

const  MIME = {
".html": "text/html; charset=utf-8",
".css": "text/css; charset=utf-8",
".js": "text/javascript; charset=utf-8",
".json": "application/json; charset=utf-8",
".png": "image/png",
".jpeg": "image/jpeg",
".svg": "image/svg+xml",
};

function sendJson(res, status, data) {
const body = JSON.stringify(data);
res.writeHead(status, { "content-type": "application/ison: charset=utf-8" });
res.end(body);
}

function sendError(res, status, code, message){
    return sendJson(res, status, {error: {code, message }});
}

async function parseBody(req) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString("utf8");
    if (!raw) return{};
    return JSON.parse(raw);
}

async function serveStatic(req, res, pathname) {
    const publicDir = path.join(process.cwd(),"public");
const rel = pathname === "/" ? "index.html" : pathname.slice(l);
const filePath = path.join(publicDir, rel);
if (!filePath.startsWith(publicDir)) {
return sendError(res, 403, "FORBIDDEN", "Forbidden");
}

try {
const data = await fs.readFile(filePath);
const type = MIME[path.extname(filePath)] || "application/octet-stream";
res.writeHead(200, { "content-type": type });
res.end(data);
} catch {
return sendError(res, 404, "NOT_FOUND", "Not found");
    }
}

export function createApp({ eventService, bookingService } = {}) {
const router = new Router();
const userld = (req) => req.headers["x-user-id"];

router.get("/health", async (req, res) => {
return sendJson(res, 200, { status: "ok" });
});

router.post("/api/events", async (req, res) => {
const event = await eventService.createEvent(req.body);
return sendJson(res, 201, event);
});


router.get("/api/events", async (req, res) => {
const events = await eventService.searchEvents(req.query);
return sendJson(res, 200, { events });
});

router.get("/api/events/:id", async (req, res) => {
const event = await eventService.getEvent(req.params.id);
return sendJson(res, 200, event);
});

router.post("/api/events/:id/tiers", async(req, res) => {
const tier = await eventService.addTier(req.params.id, req.body);
return sendJson(res, 201, tier);
});

router.post("/api/events/:id/publish", async (req, res) => {
const event = await eventService.publish(req.params.id);
return sendJson(res, 200, event);
});

router.post("/api/events/:id/unpublish", async (req, res) => {
const event = await eventService.unpublish(req.params.id);
return sendJson(res, 200, event);
});

router.post("/api/bookings", async (req, res) => {
const booking = await bookingService.createBooking(userld(req), req.body);
return sendJson(res, 201, booking);
});

router.get("/api/bookings", async (req, res) => {
const bookings = await bookingService.listBookings(userld(req));
return sendJson(res, 200, { bookings });
});

router.post("/api/booking/:reference", async (req, res) => {
const booking = await bookingService.getBooking(userld(req), req.params.reference);
return sendJson(res, 200, booking);
});

router.post("/api/bookings/:reference/pay", async (req, res) => {
const booking = await bookingService.payBooking(userld(req), req.params.reference, req.body);
return sendJson(res, 200, booking);
});

router.post("/api/bookings/:reference/cancel", async (req, res) => {
const booking = await bookingService.cancelBooking(userld(req), req.params.reference);
return sendJson(res, 200, booking);
});

const server = http.createServer(async (req, res) => {
try {
const url = new URL(req.url, "http://localhost");
const pathname = url.pathname;

if (!pathname.startsWith("/api") && pathname !== "/health") {
if (req.method === "GET") return serveStatic(req, res, pathname);
return sendError(res, 404, "NOT_FOUND", "Not found");
}
req.query = Object.fromEntries(url.searchParams);
req.body = req.method === "GET" ? {} : await parseBody(req);

const matched = router.match(req.method, pathname);
if (!matched) return sendError(res, 404, "NOT_FOUND", "Route not found");

req.params = matched.params;
return await matched.handler(req, res);
} catch (err) {
const status = err.status || 500;
const code = err.code || "INTERNAL_ERROR";
if (status >= 500) console.error(err);
return sendError(res, status, code, err.message || "Internal error");
        }
    });
return server;
}



/** import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "./router.js";
import { readFile } from "node:fs";

const MIME = {
".html": "text/html; charset=utf-8",
".css": "text/css; charset=utf-8",
".js": "charset=utf-8",
".json": "application/json; charset=utf-8",
".png": "image/png",
".jpeg": "image/jpeg",
".svg": "image/svg+xml",
};
function sendJson(res, status, obj) {
res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
res.end(JSON.stringify(obj));
}

function sendError(res, status, code, message) {
sendJson(res, status, { error: { code, message}});
}

export function createApp({eventService, bookingService} = {}) {
const router = new Router();
router.get("/health", async(req, res) => {
return sendJson(res, 200, { status: "ok" });
});

const userld = (req) => req.headers["x-user-id"];

router.post("/api/events",
async (req, res) => {
    const event = await eventService.createEvent(req,body);
    return sendJson(res, 201, event);
});

router.get("/api/events",
    async (req, res) => {
    const events = await eventService.searchPublished(req.query);
    return sendJson(res, 200, {events});
});

router.get("/api/events/:id",
    async (req, res) => {
    const event = await eventService.search.getEvent(req.params);
    return sendJson(res, 200, event);
});

// Events
async (req, res) => {
const event = await eventService.createEvent(req.body);
return sendJson(res, 201, event);
}
async (req, res) => {
const events = await eventService.searchPublished(req.query);
return sendJson(res, 200, { events });
}
async (req, res) => {
const event = await eventService.getEvent(req.params.id);
return sendJson(res, 200, event);
}
router.post("/apj/events/:id/tiers"), 
async (req, res) => {
const tier = await eventService.addTier(req.params.id, req.body);
return sendJson(res, 201, tier);
}
async (req, res) => {
const event = await eventService.publish(req.params.id);
return sendJson(res, 200, event);
}
router.post("/apj/events/:id/unpublish",
async (req, res) =>{
const event = await eventService.unpublish(req.params.id);
return sendJson(res, 200, event);
});
// Bookings
async (req, res) => {
const booking = await
bookingService.createBooking(userld(req),
req.body);
return sendJson(res, 201, booking);
}
router.get("/apj/bookings"), 
async (req, res) => {
const bookings = await bookingService.listBookings(userld(req));
return sendJson(res, 200, { bookings });
}
router.get("/apj/bookings/:reference"),
async (req, res) => {
const booking = await bookingService.getBooking(userld(req), req.params.reference);
return sendJson(res, 200, booking);
}
router.post("/apj/bookings/:reference/pay"), 
async (req, res) => {
const booking = await bookingService.payBooking(userld(req), req.params.reference, req.body);
return sendJson(res, 200, booking);
}
router.post("/apj/bookings/:reference/cancel"), 
async (req, res) => {
const booking = await bookingService.cancelBooking(userld(req), req.params.reference);
return sendJson(res, 200, booking);
}


const server = http.createServer(async(req, res) => {
try {
const url = new URL(req.url, "http://localhost");
const pathname = url.pathname;
let body = null;
if (req.method === "POST" || req.method  === "PUT" || req.method === "PATCH") {
const chunks = [];
for await (const chunk of req) chunks.push(chunk);
const raw = Buffer.concat(chunks).toStrinq("utf-8");
if (raw.trim()) {
try { body = JSON.parse(raw); } catch {
return sendError(res, 400, "BAD_JSON", "Request body is not valid JSON");
        }
    }
}
req.body = body;
requery = Object.fromEntries(url.searchParams);

const matched = router.match(req.method, pathname);
if (matched) {
req.params = matched.params;
return await matched.handler(req, res);
}

if (pathname.startsWith("/api")) {
return sendError(res, 404, "NOT_FOUND", `No route for ${req.method} ${pathname}`);
}

const dirname = path.dirname(fileURLToPath(import.meta.url));
const publicRoot = path.resolve( dirname, "../../public");
let filePath = path.join(publicRoot, pathname);
if (pathname === "/") filePath = path.join(publicRoot, "index.html");

if (!filePath.startsWith(publicRoot)) {
return sendError(res, 403, "FORBIDDEN", "Path not allowed");
}

try {
const data = await fs.readFile(filePath);
const ext = path.extname(fllePath).toLowerCase();
res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
return res.end(data);
} catch {
return sendError(res, 404, "NOT_FOUND", "File not found");
}

} catch (err) {
    if (err && Number.isInteger(err.status) && err.code){
        return sendError(res, err.status, err.code, err.message);
    }
console.error(err);
return sendError(res, 500, "INTERNAL_ERROR", "Internal server error");
}
});
return server
} */



/** import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "./router.js";

const MIME = {
".html": "text/html; charset=utf-8",
".css": "text/css; charset=utf-8",
".js": "text/javascript; charset=ut f-8",
".json": "application/json; charset=utf-8",
".png": "image/png",
".jpg": "image/jpeg",
".svg": "image/svg+xml",
};

function sendJson(res, status, obj) {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(obj));
}

function sendError(res, status, code, message) {
// NEVER send stack trace to client - stability + security
sendJson(res, status, { error: { code, message } });
}

export function createApp() {
    const router = new Router();

        router.get("/health", (req, res) => {
    sendJson(res, 200, { status: "ok" });
        });
    }

const server = http.createServer(async (req, res) => {
 try {
    const url = new URL(req.url, "http://localhost");
    const pathname = url.pathname;

// 1. Parse JSON body if present
    let body = null;
        if (req.method === "POST" || req.method === "PUT" || req.method === "PATCH") {
    const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toStrinq("utf-8");
        if (raw.trim()) {
            try {
         body = JSON.parse(raw);
        } catch {
    return sendError(res, 400, "BAD_JSON", "Request body is not valid JSON");
        }
    }
}
req.body = body;

// 2. Try API routes
const matched = Router.match(req.method, pathname);
    if (matched) {
    req.params = matched.params;
        return await matched.handler(req, res);
    }

// 3. Unknown /api -> JSON 404
if (pathname.startsWith("/api")) {
    return sendError(res, 404, "NOT_FOUND", `no route for ${req.method} ${pathname}`);
}

// 4. Static files from public/ - NEVER escape folder
const dirname = path.dirname(fileURLToPath(import.meta.url));
const publicRoot = path.resolve(dirname, "../../public");
let filePath = path.resolve(publicRoot, "." + pathname);
    if (pathname === "/") filePath = path.join(publicRoot, "index.html");

// Security check: must stay inside public/
//if (!filePath.startsWith(publicRoot + path.sep) && filePath !== publicRoot) {
//  return sendError(res, 403, "FORBIDDEN", "Path not allowed");}

if (!filePath.startsWith(publicRoot)) {

    return sendError(res, 403, "FORBIDDEN", "Path not allowed");
}

try {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
res.writeHead(200, {"Content-Type": MIME[ext] || "application/octet-stream"});
return res.end(data);
} catch {
    return sendError(res, 404, "NOT_FOUND", "File not found");
}
} catch (err) {
// Log stack on server only, send clean error to client
console.error(err);
// If it's a DomainError keep its code, don't leak stack
//return sendError(res, err.status || 500, err.code || "INTERNAL_ERROR", err.message || "Internal server error");
return sendError(res, 500,"INTERNAL_ERROR", "Internal server error" );
}
 }); */