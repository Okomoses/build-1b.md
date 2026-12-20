export function createMemoryRepository() {
const events = new Map();
const tiers = new Map();
const bookingsByRef = new Map();
return {
async insertEvent(event) { 
    events.set(event.id, event); return event;
    },
async getEvent(id) { return events.get(id) ?? null;
    },
async listEvents() { return [...events.values()]; 
    },
async updateEvent(event) { 
    events.set(event.id, event); return event;
    },
async insertTier(tier) { 
    tiers.set(tier.id, tier); return tier; 
    },
async getTier(id) { return tiers.get(id) ?? null; 
    },
async listTiersByEvent(eventId) {
    return [...tiers.values()].filter((t) => t.eventId === eventId); 
    },
async updateTier(tier) { tiers.set(tier.id, tier); return tier; 
    },
async reserveSeats(tierId, qty) {
    const t = tiers.get(tierId);
    if (!t || t.booked + qty > t.capacity) return false;
    t.booked += qty; return true;
    },
async releaseSeats(tierId, qty) {
    const t = tiers.get(tierId);
    if (t) t.booked = Math.max(0, t.booked - qty);
    },
async insertBooking(booking) {
    bookingsByRef.set(booking.reference, booking); 
    return booking;
    },
async getBookingByReference(reference) {
    return bookingsByRef.get(reference) ?? null;
    },
async updateBooking(booking){ 
    bookingsByRef.set(booking.reference, booking); 
    return booking; 
    },
async listBookings() { return [...bookingsByRef.values()]; 
        },
    };
}

