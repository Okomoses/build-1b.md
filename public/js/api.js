const uid = localStorage.getItem("uid") || (() => { const id = "usr_" + Math.random().toString(36).slice(2, 10); localStorage.setItem("uid", id); return id; })();
async function req(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", "x-user-id": uid, ...(opts.headers || {}) } });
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
