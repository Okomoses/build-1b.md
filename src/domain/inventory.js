import { DomainError } from "./errors.js";
import { newId, newReference } from "./ids.js";
import  {waitlistQueue} from "./waitlistsQueue.js";
import { sortEventsByDate } from "./sorting.js";
export function createStore() {
    return {
        events: new Map(),
        bookingsByRef: new Map(), 
        waitlists: new Map(),
    };
}
export function createEvent(store, { title, city, venue, date }) {
if (!title || typeof title !== "string" || !title.trim())
throw new DomainError("VALlDATlON", "Title is required");
if (!city || typeof city !== "string" || !city.trim())
throw new DomainError("VALlDATlON", "City is required");
if (!venue || typeof venue !== "string" || !venue.trim())
throw new DomainError("VALlDATlON", "Venue is required");
const parsedDate = new Date(date);
if (!date || isNaN(parsedDate.getTime()))
throw new DomainError("VALlDATlON", "Date is not a real date");
const event = {
id: newId(),
title: title.trim(),
city: city.trim(),
venue: venue.trim(),
date: parsedDate.toISOString(),
status: "draft",
tiers: new Map(),
}
store.events.set(event.id, event);
return event;
}

export function addTier(store, eventId, name, priceCents, capacity ) {
const event = store.events.get(eventId);
if (!event) throw new DomainError("NOT_FOUND", "Event not found");

if (!name || typeof name !== "string" || !name.trim())
throw new DomainError("VALlDATlON", "Tier name is required");
if (!Number.isInteger(priceCents) || priceCents < 0)
throw new DomainError("VALlDATlON", "Price must be whole cents");
if (!Number.isInteger(capacity) || capacity < 1)
throw new DomainError("VALlDATlON", "Capacity must be at least 1");

const tier = { name: name.trim(), priceCents, capacity, sold: 0, booked: 0 };
event.tiers.set(tier.name, tier);
return tier;
}

export function publishEvent(store, eventId) {
 const event = store.events.get(eventId);
 if (!event) throw new DomainError ("NOT_FOUND", "Event not found");
 if (event.status !== "draft")  
    throw new DomainError("CONFLlCT", "Only draft events can be published");
 if (event.tiers.size === 0)
    throw new DomainError("INVALID_STATE", "Cannot publish event with no tiers");
event.status = "published";
return event;
    }

export function unpublishEvent(store, eventId) {
const event = store.events.get(eventId);
    if (!event) throw new DomainError("NOT_FOUND", "Event not found");
if (event.status !== "published") throw new DomainError("CONFLlCT", "Only published events can be unpublished");
event.status = "draft";
return event;
}

export function listEventsSummaries(store, { publishedOnly = true} = {}) {
 const summaries = [];
 for (const event of store.events.values()) {
    if (publishedOnly && event.status !== "published") continue;
 const tiers = [...event.tiers.values()];
 const minPriceCents = tiers.length === 0 ? null : Math.min(...tiers.map((t) => t.priceCents));
const availableSeats = tiers.reduce( (sum, t) => sum + (t.capacity - t.booked), 0);
summaries.push({
    id: event.id,
    title: event.title,
    city: event.city,
    venue: event.venue,
    date: event.date,
    status: event.status,
    minPriceCents,
    availableSeats
});
}
return summaries;
}

export function bookTickets(store, eventId, tierName, buyerName, quantity) {
if (!buyerName) throw new DomainError("VALlDATlON", "Buyer name required");
if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10)
throw new DomainError("VALIDATION", "Quantity must be 1 to 10");
const event = store.events.get(eventId);
if (!event) throw new DomainError("NOT_FOUND", "Event not found");
const tier = event.tiers.get(tierName);
if (!tier) throw new DomainError("NOT_FOUND", "Tier not found");
const available = tier.capacity - tier.booked;
if (quantity > available) {
    throw new DomainError("SOLD_OUT", `Only ${available} seats left`);
}
tier.booked += quantity;
tier.sold += quantity;

const booking = { 
    id: newId(),
    reference: newReference(), 
    eventId, tierName, buyerName, quantity,
totalCents: tier.priceCents * quantity,
status: "confirmed", 
}
store.bookingsByRef.set(booking.reference, booking);
return booking;
}
export function findBookingByReference(store, reference) {
const booking = store.bookingsByRef.get(reference);
if (!booking) throw new DomainError("NOT_FOUND", "Booking not found");

return booking;
}


export function joinWaitlist(store, eventId, tierName, buyerName, quantity) {
const key = eventId + " "+ tierName;
if (!store.waitlists.has(key)) store.waitlists.set(key, new waitlistQueue());
const queue = store.waitlists.get(key);
const entry = { buyerName, quantity, ioinedAt: Date.now() };
queue.enqueue(entry);
return { position: queue.size, entry };
}

export function cancelBooking(store, reference) {
const booking = findBookingByReference(store, reference);
if (booking.status === "cancelled") throw new DomainError("VALlDATlON", "Already cancelled");
if (booking.status === "refunded") throw new DomainError("VALlDATlON", "Already refunded");
booking.status = "cancelled"; 
const event = store.events.get(booking.eventId);
const tier = event.tiers.get(booking.tierName);
tier.booked -= booking.quantity;
tier.sold -= booking.quantity;
const key = booking.eventId + " " + booking.tierName;
const queue = store.waitlists.get(key);
let promoted = null;
if (queue && !queue.isEmpty()) {promoted = queue.dequeue(); }
return { cancelled: booking, promoted, refundCents: booking.totalCents };
}

export function listEvents(store, { city, status } = {}) {
let events = [...store.events.values()];
if (city) {
events = events.filter(
(e) => e.city.toLowerCase() === city.toLowerCase()
    );
}
if (status) {
events = events.filter((e) => e.status === status);
    }
events = sortEventsByDate(events);
return events;
}

export function searchEvents(store, { city, maxPriceCents, onlvAvailable = false, query} = {}) {
// 1. Filter ONCE - O(n), only published events
let results = [...store.events.values()].filter((e) => {
    if (e.status !== "published") return false;
    if (city && e.city.toLowerCase() !== city.toLowerCase()) return false;
    if (query && !e.title.toLowerCase().includes(query.toLowerCase())) return false;

const tiers = [...e.tiers.values()];
    if (tiers.length === 0) return false;
// min price for this event
let minPrice = tiers[0].priceCents;
    for (const t of tiers) if (t.priceCents < minPrice) minPrice = t.priceCents;
    if (maxPriceCents !== undefined && minPrice > maxPriceCents) return false;
    if (onlvAvailable) {
const hasSeat = tiers.some((t) => t.capacity - t.sold > 0);
    if (!hasSeat) return false; 
    } 
    return true;
});
// 2. Sort ONCE - stable, by date, then by title if same date
results.sort((a, b) => {
const dateDiff = new Date(a.date) - new Date(b.date);
    if (dateDiff !== 0) return dateDiff;
    return a.title.localeCompare(b.title);
});
return results;
}
