import { newId, newReference } from "../domain/ids.js";
import { systemClock } from "../lib/clock.js";
import { AppError, validation, notFound, forbidden, conflict } from "../lib/errors.js";

export function createWaitlistService(repo, { clock = systemClock, offerMs = 5 * 60 * 1000, holdMs = 10 * 60 * 1000 } = {}) {
  const nowIso = () => clock.now().toISOString();
  async function offerNext(tierId) {
    const offered = [];
    for (;;) {
      const tier = await repo.getTier(tierId);
      if (!tier) return offered;
      const available = tier.capacity - tier.booked;
      const waiting = (await repo.listWaitlistByTier(tierId))
        .filter((w) => w.status === "waiting")
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const head = waiting[0];
      if (!head || head.quantity > available) return offered;
      if (!(await repo.reserveSeats(tierId, head.quantity))) return offered;
      const entry = await repo.transitionWaitlist(head.id, "waiting", {
        status: "offered",
        offerExpiresAt: new Date(clock.nowMs() + offerMs).toISOString(),
      });
      if (!entry) { await repo.releaseSeats(tierId, head.quantity); return offered; }
      offered.push(entry);
    }
  }
  return {
    offerNext,
    async join(userId, input = {}) {
      if (!userId) throw new AppError(401, "UNAUTHENTICATED", "Authentication is required");
      const { tierId } = input;
      const quantity = input.quantity ?? 1;
      if (typeof tierId !== "string" || !tierId) throw validation("tierId is required");
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) throw validation("quantity must be an integer between 1 and 100");
      const tier = await repo.getTier(tierId);
      if (!tier) throw notFound("Ticket tier not found");
      const mine = (await repo.listWaitlistByTier(tierId)).filter((w) => w.userId === userId && ["waiting", "offered"].includes(w.status));
      if (mine.length) throw conflict("ALREADY_ON_WAITLIST", "You are already on the waitlist for this tier");
      if (tier.capacity - tier.booked >= quantity) throw conflict("NOT_SOLD_OUT", "This tier still has seats available");
      const entry = { id: newId(), tierId, userId, quantity, status: "waiting", createdAt: nowIso() };
      await repo.insertWaitlist(entry);
      return entry;
    },
    async listMine(userId) {
      if (!userId) throw new AppError(401, "UNAUTHENTICATED", "Authentication is required");
      return repo.listWaitlistByUser(userId);
    },
    async accept(userId, id) {
      if (!userId) throw new AppError(401, "UNAUTHENTICATED", "Authentication is required");
      const entry = await repo.getWaitlist(id);
      if (!entry) throw notFound("Waitlist entry not found");
      if (entry.userId !== userId) throw forbidden("This offer belongs to another user");
      if (entry.status !== "offered") throw conflict("INVALID_STATE", `Cannot accept a ${entry.status} waitlist entry`);
      if (Date.parse(entry.offerExpiresAt) <= clock.nowMs()) {
        await this.expireOffers();
        throw conflict("OFFER_EXPIRED", "This offer has expired");
      }
      const tier = await repo.getTier(entry.tierId);
      const booking = {
        id: newId(), reference: newReference(), userId, tierId: entry.tierId,
        quantity: entry.quantity, totalCents: tier.priceCents * entry.quantity,
        status: "pending", chargeId: null, createdAt: nowIso(),
        expiresAt: new Date(clock.nowMs() + holdMs).toISOString(),
      };
      const accepted = await repo.transitionWaitlist(id, "offered", { status: "accepted", bookingReference: booking.reference });
      if (!accepted) throw conflict("INVALID_STATE", "This offer is no longer available");
      await repo.insertBooking(booking);
      return booking;
    },
    async expireOffers() {
      let expired = 0;
      for (const entry of await repo.listWaitlist()) {
        if (entry.status !== "offered" || Date.parse(entry.offerExpiresAt) > clock.nowMs()) continue;
        const done = await repo.transitionWaitlist(entry.id, "offered", { status: "expired" });
        if (!done) continue;
        expired++;
        await repo.releaseSeats(entry.tierId, entry.quantity);
        await offerNext(entry.tierId);
      }
      return expired;
    },
  };
}
