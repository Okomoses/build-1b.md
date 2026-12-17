/** 
import http from "node:http";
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



import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "./router.js";

const MIME = {
".html": "text/html; charset=utf-8",
".css": "text/css; charset=utf-8",
".js": "charset=utf-8",
".json": "application/json; charset=utf-8",
".png": "image/png",
".jpeg": "image/jpeg",
".syg": "image/syg+xml",
};

function sendJson(res, status, obj) {
res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
res.end(JSON.stringify(obj));
}

function sendError(res, status, code, message) {
sendJson(res, status, { error: { code, message}});
}

export function createApp() {
const router = new Router();
router.get("/health", (req, res) => {
sendJson(res, 200, { status: "0k" });
});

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
console.error(err);
return sendError(res, 500, "INTERNAL_ERROR", "Internal server error");
}
});
return server
}

