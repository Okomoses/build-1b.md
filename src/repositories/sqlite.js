const toEvent = (r) => r && ({ id: r.id, title: r.title, city: r.city, venue: r.venue, date: r.date, status: r.status, organizerId: r.organizer_id ?? null, createdAt: r.created_at });
const toTier = (r) => r && ({ id: r.id, eventId: r.event_id, name: r.name, priceCents: r.price_cents, capacity: r.capacity, booked: r.sold });
const toBooking = (r) => r && ({ id: r.id, reference: r.reference, userId: r.user_id, tierId: r.tier_id, quantity: r.quantity, totalCents: r.total_cents, status: r.status, chargeId: r.charge_id ?? undefined, createdAt: r.created_at, paidAt: r.paid_at ?? undefined, expiresAt: r.expires_at ?? undefined, cancelledAt: r.cancelled_at ?? undefined, refundCents: r.refund_cents ?? undefined, checkedInAt: r.checked_in_at ?? undefined });
const toWaitlist = (r) => r && ({ id: r.id, tierId: r.tier_id, userId: r.user_id, quantity: r.quantity, status: r.status, createdAt: r.created_at, offerExpiresAt: r.offer_expires_at ?? undefined, bookingReference: r.booking_reference ?? undefined });

function toUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}
export function createSqliteRepository(db) {
  return {
    async insertUser(u) {
      db.prepare("INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)").run(u.id, u.email, u.passwordHash, u.role, u.createdAt);
      return u;
    },
    async getUserByEmail(email) { return toUser(db.prepare("SELECT * FROM users WHERE email = ?").get(email)); },
    async getUserById(id) { return toUser(db.prepare("SELECT * FROM users WHERE id = ?").get(id)); },
    async insertEvent(e) {
      db.prepare("INSERT INTO events (id,title,city,venue,date,status,organizer_id,created_at) VALUES (?,?,?,?,?,?,?,?)").run(e.id, e.title, e.city, e.venue, e.date, e.status, e.organizerId ?? null, e.createdAt);
      return e;
    },
    async getEvent(id) { return toEvent(db.prepare("SELECT * FROM events WHERE id = ?").get(id)) ?? null; },
    async listEvents() { return db.prepare("SELECT * FROM events").all().map(toEvent); },
    async updateEvent(e) {
      db.prepare("UPDATE events SET title=?, city=?, venue=?, date=?, status=? WHERE id=?").run(e.title, e.city, e.venue, e.date, e.status, e.id);
      return e;
    },
    async insertTier(t) {
      db.prepare("INSERT INTO ticket_tiers (id,event_id,name,price_cents,capacity,sold) VALUES (?,?,?,?,?,?)").run(t.id, t.eventId, t.name, t.priceCents, t.capacity, t.booked);
      return t;
    },
    async getTier(id) { return toTier(db.prepare("SELECT * FROM ticket_tiers WHERE id = ?").get(id)) ?? null; },
    async listTiersByEvent(eventId) { return db.prepare("SELECT * FROM ticket_tiers WHERE event_id = ?").all(eventId).map(toTier); },
    async updateTier(t) {
      db.prepare("UPDATE ticket_tiers SET sold = ? WHERE id = ?").run(t.booked, t.id);
      return t;
    },
    async reserveSeats(tierId, qty) {
      const r = db.prepare("UPDATE ticket_tiers SET sold = sold + ? WHERE id = ? AND sold + ? <= capacity").run(qty, tierId, qty);
      return r.changes > 0;
    },
    async releaseSeats(tierId, qty) {
      db.prepare("UPDATE ticket_tiers SET sold = MAX(0, sold - ?) WHERE id = ?").run(qty, tierId);
    },
    async insertBooking(b) {
      db.prepare("INSERT OR IGNORE INTO users (id) VALUES (?)").run(b.userId);
      db.prepare("INSERT INTO bookings (id,reference,user_id,tier_id,quantity,total_cents,status,charge_id,created_at,paid_at,expires_at,cancelled_at,refund_cents) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .run(b.id, b.reference, b.userId, b.tierId, b.quantity, b.totalCents, b.status, b.chargeId ?? null, b.createdAt, b.paidAt ?? null, b.expiresAt ?? null, b.cancelledAt ?? null, b.refundCents ?? null);
      return b;
    },
    async getBookingByReference(ref) {
      return toBooking(db.prepare("SELECT * FROM bookings WHERE reference = ?").get(ref)) ?? null;
    },
    async updateBooking(b) {
      db.prepare("UPDATE bookings SET status=?, charge_id=?, paid_at=?, expires_at=?, cancelled_at=?, refund_cents=? WHERE reference=?")
        .run(b.status, b.chargeId ?? null, b.paidAt ?? null, b.expiresAt ?? null, b.cancelledAt ?? null, b.refundCents ?? null, b.reference);
      return b;
    },
    async listBookings() { return db.prepare("SELECT * FROM bookings").all().map(toBooking); },
    async transitionBooking(reference, fromStatus, patch) {
      const cur = toBooking(db.prepare("SELECT * FROM bookings WHERE reference = ?").get(reference));
      if (!cur || cur.status !== fromStatus) return null;
      const next = { ...cur, ...patch };
      const r = db.prepare("UPDATE bookings SET status=?, charge_id=?, paid_at=?, expires_at=?, cancelled_at=?, refund_cents=? WHERE reference=? AND status=?")
        .run(next.status, next.chargeId ?? null, next.paidAt ?? null, next.expiresAt ?? null, next.cancelledAt ?? null, next.refundCents ?? null, reference, fromStatus);
      return r.changes > 0 ? next : null;
    },
    async checkInBooking(reference, checkedInAt) {
      const r = db.prepare("UPDATE bookings SET status='checked_in', checked_in_at=? WHERE reference=? AND status='paid'")
        .run(checkedInAt, reference);
      return r.changes > 0 ? toBooking(db.prepare("SELECT * FROM bookings WHERE reference = ?").get(reference)) : null;
    },
    async insertWaitlist(w) {
      db.prepare("INSERT OR IGNORE INTO users (id) VALUES (?)").run(w.userId);
      db.prepare("INSERT INTO waitlist_entries (id,tier_id,user_id,quantity,status,created_at,offer_expires_at,booking_reference) VALUES (?,?,?,?,?,?,?,?)")
        .run(w.id, w.tierId, w.userId, w.quantity, w.status, w.createdAt, w.offerExpiresAt ?? null, w.bookingReference ?? null);
      return w;
    },
    async getWaitlist(id) { return toWaitlist(db.prepare("SELECT * FROM waitlist_entries WHERE id = ?").get(id)) ?? null; },
    async listWaitlistByTier(tierId) { return db.prepare("SELECT * FROM waitlist_entries WHERE tier_id = ? ORDER BY created_at, rowid").all(tierId).map(toWaitlist); },
    async listWaitlistByUser(userId) { return db.prepare("SELECT * FROM waitlist_entries WHERE user_id = ? ORDER BY created_at, rowid").all(userId).map(toWaitlist); },
    async listWaitlist() { return db.prepare("SELECT * FROM waitlist_entries ORDER BY created_at, rowid").all().map(toWaitlist); },
    async transitionWaitlist(id, fromStatus, patch) {
      const cur = toWaitlist(db.prepare("SELECT * FROM waitlist_entries WHERE id = ?").get(id));
      if (!cur || cur.status !== fromStatus) return null;
      const next = { ...cur, ...patch };
      const r = db.prepare("UPDATE waitlist_entries SET status=?, offer_expires_at=?, booking_reference=? WHERE id=? AND status=?")
        .run(next.status, next.offerExpiresAt ?? null, next.bookingReference ?? null, id, fromStatus);
      return r.changes > 0 ? next : null;
    },
  };
}




