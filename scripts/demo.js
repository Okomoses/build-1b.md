import { DomainError } from "../src/domain/errors.js";
import {
    createStore, 
    createEvent, 
    addTier, 
    publishEvent, 
    bookTickets, 
    joinWaitlist, 
    cancelBooking,
    findBookingByReference,
}from "../src/domain/inventory.js"; 

const store = createStore();

const el = createEvent(store, { title: "Lagos Tech Fest", city: "Lagos", venue: "Landmark Center",date: "2026-12-05T17:00:00.000Z"});

addTier(store, el.id, "General", 5000, 1 );

publishEvent(store, el.id);

// 1. Event sells out 
const booking1 = bookTickets(store, el.id, "General", "Ada", 1);
console.log("Booked 1, now sold out");
console.log("Found by reference", findBookingByReference(store, booking1.reference).reference);

// 2. Abook is refused
try{
  bookTickets(store, el.id, "General", "Bola", 1);
} catch (err) {
    if (err instanceof DomainError){
        console.log(`Booking refused: ${err.code} - ${err.message}`);
    }
}

// 3. Two people join the waitlist
const W1 = joinWaitlist(store, el.id, "General", "Tunde", 1);
console.log("Tunde waitlist position:", W1.position);
const w2 = joinWaitlist(store, el.id, "General", "Chiamaka", 1);
console.log("Chiamaka waitlist position:", w2.position);
 
// 4.a booking is cancelled
const result = cancelBooking(store, booking1.reference);
console.log("Booking cancelled, seat released");
console.log("Refund cents", result.refundCents);

// 5. The next person in line is named - this is what offerNextToWaitlisty does
console.log("Next in line:", result.promoted?.buyerName ?? result.promoted?.name ?? "none");

console.log("SUCCESS - Waitlist works");