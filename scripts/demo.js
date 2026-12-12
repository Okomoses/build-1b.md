import { createStore, createEvent, addTier, publishEvent, listEvents } from "../src/domain/inventory.js";
const store = createStore();

const el = createEvent(store, { title: "Lagos Tech Fest", city: "Lagos", venue: "Landmark",date: "2026-12-20"});
const e2 = createEvent(store, { title: "Abuja Music Night", city: "Abuja", venue: "Arena",date: "2026-12-10"});
addTier(store, el.id, { name: "General", priceCents: 5000, capacity: 100 });

publishEvent(store, el.id);
console.log("el status:", el.status);

console.log("All:", listEvents(store).map(e => e.title));
console.log("Lagos only:", listEvents(store, { city: "Lagos" }).map(e => e. title));
console.log("Published only:", listEvents(store, { status: "published" }).map(e => e.title));
console.log("SUCCESS - Build 2 Step 2 works");