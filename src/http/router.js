export class Router {
constructor() {
this.routes = [];
}
add(method, path, handler) {
const segments = path.split("/").filter(Boolean);
this.routes.push({ method, path, segments, handler });
}
get(path, handler) { this.add("GET", path,handler); }
post(path, handler) { this.add("POST", path, handler); }

match(method, pathname) {
const parts = pathname.split("/").filter(Boolean);
    for (const r of this.routes) {
    if (r.method !== method) continue;
    if (r.segments.length !== parts.length) continue;
const params = {};
let ok = true;
    for (let i = 0; i < r.segments.length; i++) {
const seg = r.segments[i];
    if (seg.startsWith(":")) {
    params[seg.slice(1)] = decodeURIComponent(parts[i]);
} else if (seg !== parts[i]) {
    ok = false;
    break;
}
    }
    if (ok) return { handler: r.handler, params };
}
return null;
    }
}
