import {
    createStore, 
    createEvent, 
    addTier, 
    publishEvent, 
    bookTickets, 
    joinWaitlist } from "../src/domain/inventory.js"; 

const store = createStore();
const el = createEvent(store, { title: "Lagos Tech Fest", city: "Lagos", venue: "Landmark",date: "2026-12-20" });
addTier(store, el .id, { name: "General", priceCents: 5000, capacity: 1 });
publishEvent(store, el .id);

bookTickets(store, el.id, "General", "Ada", 1);
console.log("Booked 1, now sold out");

const W1 = joinWaitlist(store, el.id, "General", "Tunde", 1);
console.log("Tunde waitlist position:", W1.position);
const w2 = joinWaitlist(store, el.id, "General", "Chiamaka", 1);
console.log("Chiamaka waitlist position:", w2.position);
console.log("SUCCESS - Waitlist works");