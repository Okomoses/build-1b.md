import { DomainError } from "./errors.js";
import { newId, newReference } from "./ids.js";
import  {waitlistQueue} from "./waitlistsQueue.js";

export function createStore() {
    return {
        events: new Map(),
        bookingsByRef: new Map(), 
        waitlists: new Map(),
    };
}

export function  createEvent(store, {title, date}) {
    if (!title) throw new DomainError("VALIDATION", "Title is required");
    if (!date) throw new DomainError("VALIDATION", "date is required");
    const event = {
        id: newId(), title, date, tiers: new Map()
    };
    store.events.set(event.id, event);
    return event;
}

export function addTier(store, eventld, { name, priceCents, capacity }) {
if (!Number.isInteger(priceCents) || priceCents < 0)
throw new DomainError("VALlDATlON", "Price must be whole cents");
if (capacity <= 0)
throw new DomainError("VALlDATlON", "Capacity must be > 0");
const event = store.events.get(eventld);
if (!event) throw new DomainError("NOT_FOUND", "Event not found");
const tier = { name, priceCents, capacity, booked: 0};
event.tiers.set(name, tier);
return tier;
}

export function bookTickets(store, eventld, tierName, buyerName, quantity) {
if (!buyerName) throw new DomainError("VALlDATlON", "Buyer name required");
if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10)
throw new DomainError("VALlDATlON", "Quantity must be 1 to 10");
const event = store.events.get(eventld);
if (!event) throw new DomainError("NOT_FOUND", "Event not found");
const tier = event.tiers.get(tierName);
if (!tier) throw new DomainError("NOT_FOUND", "Tier not found");
const available = tier.capacity - tier.booked;
if (quantity > available) {
    throw new DomainError("SOLD_OUT", `Only ${available} seats left`);
}
tier.booked += quantity;
const booking = { 
    id: newId(),
    reference: newReference(), 
    eventld, tierName, buyerName, quantity,
totalCents: tier.priceCents * quantity,
status: "confirmed", 
}
store.bookingsByRef.set(booking.reference, booking);
return booking;
}
export function findBookinqBvReference(store, reference) {
const booking = store.bookingsByRef.get(reference);
if (!booking) throw new ("NOT_FOUND", "Booking not found");
return booking;
}
export function joinWaitlist(store, eventld, tierName, buyerName, quantity) {
const key = eventld + " "+ tierName;
if (!store.waitlists.has(key)) store.waitlists.set(key, new waitlistQueue());
const queue = store.waitlists.get(key);
const entry = { buyerName, quantity, ioinedAt: Date.now() };
queue.enqueue(entry);
return { position: queue.size, entry };
}
export function cancelBookinq(store, reference) {
const booking = findBookinqBvReference(store, reference);
if (booking.status === "cancelled") throw new DomainError("VALlDATlON", "Already cancelled");
if (booking.status === "refunded") throw new DomainError("VALlDATlON", "Already refunded");
booking.status = "cancelled"; 
const event = store.events.get(booking.eventld);
const tier = event.tiers.get(booking.tierName);
tier.booked -= booking.quantity;
const key = booking.eventld + " " + booking.tierName;
const queue = store.waitlists.get(key);
let promoted = null;
if (queue && !queue.isEmpty()) {
promoted = queue.dequeue();
return { cancelled: booking, promoted, refundCents: booking.totalCents };
}}