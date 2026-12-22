export const getToken = () => localStorage.getItem("authToken");
export const getUser = () => JSON.parse(localStorage.getItem("authUser") || "null");
export function logout() { localStorage.removeItem("authToken"); localStorage.removeItem("authUser"); }
function saveAuth(result) { localStorage.setItem("authToken", result.token); localStorage.setItem("authUser", JSON.stringify(result.user)); return result; }
async function req(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", ...(getToken() ? { Authorization: "Bearer " + getToken() } : {}), ...(opts.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const err = new Error(data?.error?.message || res.statusText); err.code = data?.error?.code; err.status = res.status; throw err; }
  return data;
}
export function listEvents({ q = "", city = "", maxPriceCents = null, sort = "date" } = {}) {
  const p = new URLSearchParams({ sort });
  if (q) p.set("q", q);
  if (city) p.set("city", city);
  if (maxPriceCents != null) p.set("maxPriceCents", maxPriceCents);
  return req("/api/events?" + p);
}
export const getEvent = (id) => req("/api/events/" + encodeURIComponent(id));
export const createBooking = (body) => req("/api/bookings", { method: "POST", body: JSON.stringify(body) });
export const pay = (reference, body) => req("/api/bookings/" + encodeURIComponent(reference) + "/pay", { method: "POST", body: JSON.stringify(body) });
export const register = async (body) => saveAuth(await req("/api/auth/signup", { method: "POST", body: JSON.stringify(body) }));
export const login = async (body) => saveAuth(await req("/api/auth/login", { method: "POST", body: JSON.stringify(body) }));
export const me = () => req("/api/auth/me");
export const listBookings = () => req("/api/bookings");
export const cancelBooking = (reference) => req("/api/bookings/" + encodeURIComponent(reference) + "/cancel", { method: "POST", body: "{}" });
export const myEvents = () => req("/api/events/mine");
export const createEvent = (body) => req("/api/events", { method: "POST", body: JSON.stringify(body) });
export const addTier = (id, body) => req("/api/events/" + encodeURIComponent(id) + "/tiers", { method: "POST", body: JSON.stringify(body) });
export const publishEvent = (id) => req("/api/events/" + encodeURIComponent(id) + "/publish", { method: "POST", body: "{}" });
export const unpublishEvent = (id) => req("/api/events/" + encodeURIComponent(id) + "/unpublish", { method: "POST", body: "{}" });
export const cancelPreview = (reference) => req("/api/bookings/" + encodeURIComponent(reference) + "/cancel-preview");
export const joinWaitlist = (body) => req("/api/waitlist", { method: "POST", body: JSON.stringify(body) });
export const listWaitlist = () => req("/api/waitlist");
export const acceptOffer = (id) => req("/api/waitlist/" + encodeURIComponent(id) + "/accept", { method: "POST", body: "{}" });
export const checkIn = (body) => req("/api/checkin", { method: "POST", body: JSON.stringify(body) });
