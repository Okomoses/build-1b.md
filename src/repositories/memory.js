export function createMemoryRepository() {
const events = new Map();
const tiers = new Map();
const bookingsByRef = new Map();
const usersById = new Map();
const waitlistById = new Map();
return {
async insertUser(user) { usersById.set(user.id, user); return user; },
async getUserByEmail(email) { return [...usersById.values()].find((u) => u.email === email) ?? null; },
async getUserById(id) { return usersById.get(id) ?? null; },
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
async listBookings() { return [...bookingsByRef.values()]; },
async transitionBooking(reference, fromStatus, patch) {
    const b = bookingsByRef.get(reference);
    if (!b || b.status !== fromStatus) return null;
    Object.assign(b, patch); return b;
    },
async checkInBooking(reference, checkedInAt) {
    const b = bookingsByRef.get(reference);
    if (!b || b.status !== "paid") return null;
    b.status = "checked_in"; b.checkedInAt = checkedInAt; return b;
    },
async insertWaitlist(entry) { waitlistById.set(entry.id, entry); return entry; },
async getWaitlist(id) { return waitlistById.get(id) ?? null; },
async listWaitlistByTier(tierId) { return [...waitlistById.values()].filter((w) => w.tierId === tierId); },
async listWaitlistByUser(userId) { return [...waitlistById.values()].filter((w) => w.userId === userId); },
async listWaitlist() { return [...waitlistById.values()]; },
async transitionWaitlist(id, fromStatus, patch) {
    const w = waitlistById.get(id);
    if (!w || w.status !== fromStatus) return null;
    Object.assign(w, patch); return w;
    },
    };
}

