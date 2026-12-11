import { createStore, createEvent, addTier, bookTickets, joinWaitlist,cancelBookinq } from "../src/domain/inventory.js";
const store = createStore();
const event = createEvent(store, { title: "Tech Conference", date: "2026-12-20"});
addTier(store, event.id, { name: "VIP", priceCents: 10000, capacity: 2 });
console.log("-— Event sells out ---");
const bl = bookTickets(store, event.id, "VIP", "Ayo", 1);
const b2 = bookTickets(store, event.id, "VIP", "Bola", 1);
console.log("Ayo:" , bl.reference, bl.status);
console.log("Bola:", b2.reference,  b2.status);
try {
    bookTickets(store, event.id, "VIP", "Chidi", 1);
} catch (e) {
console.log("Chidi tried to buy but:", e.code, "_" , e.message);
}
console.log("-—-Two people join waitlist ---");
joinWaitlist(store, event.id, "VIP", "Chidi", 1);
joinWaitlist(store, event.id, "VIP", "Dara", 1);
console.log("Chidi is #1 , Dara is #2");

console.log("— A booking is cancelled, nextperson name ---");
const result = cancelBookinq(store, bl .reference);
console.log("Cancelled:", result.cancelled.buyerName);
console.log("Refund:", result.refundCents, "cents");
console.log("Promoted from waitlist:", result.promoted.buyerName);