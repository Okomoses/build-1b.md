const base = "http://localhost:3000";
async function post(path, body) {
const res = await fetch(base + path, {
method: "POST",
headers: { "content-type": "application/json", "x-user-id": "usr_smoke" },
body: body ? JSON.stringify(body) : undefined,
});
const data = await res.json();
console.log(res.status, path,
JSON.stringify(data));
return data;
}
const event = await post("/api/events", {
title: "Lagos Tech Fest",
city: "Lagos",
venue: "Eko Hotel",
date: "2027-03-15"
});
const tier = await post(`/api/events/${event.id}/tiers`, {
name: "General",
priceCents: 500000,
capacity: 100,
});
await post(`/api/events/${event.id}/publish`);
const booking = await post("/api/bookings", {
    eventId: event.id,
    tierId: tier.id,
    quantity: 2,
});
await post(`/api/bookings/${booking.reference}/pay`, {
    paymentToken: "tok_test",
});
const missing = await fetch(base + "/api/events/evt_fake");
console.log(missing.status, "fake event", JSON.stringify(await missing.json()));
