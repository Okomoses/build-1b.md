import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import {Router} from "./router.js";
import { verifyToken } from "../lib/token.js";
import { AppError } from "../lib/errors.js";
import { applySecurityHeaders } from "./securityHeaders.js";
import { createRateLimiter } from "../lib/rateLimit.js";
import { signTicketToken } from "../lib/ticketToken.js";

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
res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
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
const rel = pathname === "/" ? "index.html" : pathname.slice(1);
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

function authUser(req) {
const header = req.headers["authorization"] || "";
const [scheme, token] = header.split(" ");
if (scheme !== "Bearer" || !token) {
throw new AppError(401, "UNAUTHENTICATED", "Bearer token is required");
}
return verifyToken(token);
}
export function createApp({ eventService, bookingService, authService, waitlistService, checkinService, loginLimiter = createRateLimiter({ max: 20 }), checkinLimiter = createRateLimiter({ max: 60 }) } = {}) {
const router = new Router();
const userId = (req) => authUser(req).sub;
const organizerId = (req) => { const u = authUser(req); if (u.role !== "organizer") throw new AppError(403, "FORBIDDEN", "Organizer role is required"); return u.sub; };
const staffId = (req) => { const u = authUser(req); if (u.role !== "staff") throw new AppError(403, "FORBIDDEN", "Staff role is required"); return u.sub; };
const withTicket = (b) => b && ["paid", "checked_in"].includes(b.status) && process.env.TICKET_SECRET
  ? { ...b, ticketToken: signTicketToken(b.reference) } : b;
const limit = (limiter, req) => {
  if (!limiter.allow(req.socket?.remoteAddress || "unknown")) {
    throw new AppError(429, "RATE_LIMITED", "Too many attempts, try again shortly");
  }
};

router.get("/health", async (req, res) => {
return sendJson(res, 200, { status: "ok" });
});

router.post("/api/auth/signup", async (req, res) => { return sendJson(res, 201, await authService.register(req.body)); });
router.post("/api/auth/register", async (req, res) => {
const result = await authService.register(req.body);
return sendJson(res, 201, result);
});
router.post("/api/auth/login", async (req, res) => {
limit(loginLimiter, req);
const result = await authService.login(req.body);
return sendJson(res, 200, result);
});
router.get("/api/auth/me", async (req, res) => { return sendJson(res, 200, await authService.me(userId(req))); });
router.post("/api/events", async (req, res) => {
const event = await eventService.createEvent(req.body, organizerId(req));
return sendJson(res, 201, event);
});

router.get("/api/events/mine", async (req, res) => { return sendJson(res, 200, { events: await eventService.listMine(organizerId(req)) }); });
router.get("/api/events", async (req, res) => {
const events = await eventService.searchEvents(req.query);
return sendJson(res, 200, { events });
});

router.get("/api/events/:id", async (req, res) => {
const event = await eventService.getEvent(req.params.id);
return sendJson(res, 200, event);
});

router.post("/api/events/:id/tiers", async(req, res) => {
const tier = await eventService.addTier(req.params.id, req.body, organizerId(req));
return sendJson(res, 201, tier);
});

router.post("/api/events/:id/publish", async (req, res) => {
const event = await eventService.publish(req.params.id, organizerId(req));
return sendJson(res, 200, event);
});

router.post("/api/events/:id/unpublish", async (req, res) => {
const event = await eventService.unpublish(req.params.id, organizerId(req));
return sendJson(res, 200, event);
});

router.post("/api/bookings", async (req, res) => {
const booking = await bookingService.createBooking(userId(req), req.body);
return sendJson(res, 201, booking);
});

router.get("/api/bookings", async (req, res) => {
const bookings = await bookingService.listBookings(userId(req));
return sendJson(res, 200, { bookings: bookings.map(withTicket) });
});

router.get("/api/bookings/:reference", async (req, res) => {
const booking = await bookingService.getBooking(userId(req), req.params.reference);
return sendJson(res, 200, withTicket(booking));
});

router.post("/api/bookings/:reference/pay", async (req, res) => {
const booking = await bookingService.payBooking(userId(req), req.params.reference, req.body);
return sendJson(res, 200, withTicket(booking));
});

router.post("/api/bookings/:reference/cancel", async (req, res) => {
const booking = await bookingService.cancelBooking(userId(req), req.params.reference);
return sendJson(res, 200, booking);
});

router.get("/api/bookings/:reference/cancel-preview", async (req, res) => {
return sendJson(res, 200, await bookingService.previewCancel(userId(req), req.params.reference));
});

router.post("/api/waitlist", async (req, res) => {
return sendJson(res, 201, await waitlistService.join(userId(req), req.body));
});

router.get("/api/waitlist", async (req, res) => {
return sendJson(res, 200, { entries: await waitlistService.listMine(userId(req)) });
});

router.post("/api/waitlist/:id/accept", async (req, res) => {
return sendJson(res, 201, await waitlistService.accept(userId(req), req.params.id));
});

router.post("/api/checkin", async (req, res) => {
staffId(req);
limit(checkinLimiter, req);
return sendJson(res, 200, await checkinService.checkIn(req.body));
});

const server = http.createServer(async (req, res) => {
applySecurityHeaders(res);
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

