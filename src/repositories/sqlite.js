const toEvent = (r) => r && ({ id: r.id, title: r.title, city: r.city, venue: r.venue, date: r.date, status: r.status, organizerId: r.organizer_id ?? null, createdAt: r.created_at });
const toTier = (r) => r && ({ id: r.id, eventId: r.event_id, name: r.name, priceCents: r.price_cents, capacity: r.capacity, booked: r.sold });
const toBooking = (r) => r && ({ id: r.id, reference: r.reference, userId: r.user_id, tierId: r.tier_id, quantity: r.quantity, totalCents: r.total_cents, status: r.status, chargeId: r.charge_id ?? undefined, createdAt: r.created_at, paidAt: r.paid_at ?? undefined });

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
      db.prepare("INSERT INTO bookings (id,reference,user_id,tier_id,quantity,total_cents,status,charge_id,created_at,paid_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
        .run(b.id, b.reference, b.userId, b.tierId, b.quantity, b.totalCents, b.status, b.chargeId ?? null, b.createdAt, b.paidAt ?? null);
      return b;
    },
    async getBookingByReference(ref) {
      return toBooking(db.prepare("SELECT * FROM bookings WHERE reference = ?").get(ref)) ?? null;
    },
    async updateBooking(b) {
      db.prepare("UPDATE bookings SET status=?, charge_id=?, paid_at=? WHERE reference=?")
        .run(b.status, b.chargeId ?? null, b.paidAt ?? null, b.reference);
      return b;
    },
    async listBookings() { return db.prepare("SELECT * FROM bookings").all().map(toBooking); },
  };
}




