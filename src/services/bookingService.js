import { newId, newReference } from "../domain/ids.js";
import { canTransition } from "../domain/bookingStateMachine.js";
import { calculateRefund } from "../domain/refundPolicy.js";
import { systemClock } from "../lib/clock.js";
import { AppError, validation, notFound, forbidden, conflict } from "../lib/errors.js";

function requireUser(userId) {
  if (typeof userId !== "string" || userId.trim() === "") {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication is required");
  }
  return userId.trim();
}

export function createBookingService(repo, gateway, { clock = systemClock, holdMs = 10 * 60 * 1000, seatService = null } = {}) {
  const nowIso = () => clock.now().toISOString();
  async function mustGetBooking(reference) {
    const booking = await repo.getBookingByReference(reference);
    if (!booking) throw notFound("Booking not found");
    return booking;
  }
  function mustOwn(booking, userId) {
    if (booking.userId !== userId) throw forbidden("This booking belongs to another user");
  }
  async function release(booking) {
    if (seatService) await seatService.releaseAndOffer(booking.tierId, booking.quantity);
    else await repo.releaseSeats(booking.tierId, booking.quantity);
  }
  async function refundPreview(booking) {
    if (booking.status === "pending") return { percent: 0, refundCents: 0 };
    if (booking.status !== "paid") throw conflict("INVALID_STATE", `Cannot cancel a ${booking.status} booking`);
    const tier = await repo.getTier(booking.tierId);
    const event = tier && await repo.getEvent(tier.eventId);
    if (!event) throw notFound("Event not found");
    return calculateRefund({ amountCents: booking.totalCents, startsAt: event.date, now: clock.now() });
  }
  async function expireBooking(booking) {
    const done = await repo.transitionBooking(booking.reference, "pending", { status: "cancelled", cancelledAt: nowIso() });
    if (!done) return null;
    await release(done);
    return done;
  }
  return {
    expireBooking,
    async createBooking(userId, input = {}) {
      const user = requireUser(userId);
      const { eventId, tierId, quantity } = input;
      if (typeof eventId !== "string" || !eventId) throw validation("eventId is required");
      if (typeof tierId !== "string" || !tierId) throw validation("tierId is required");
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) throw validation("quantity must be an integer between 1 and 100");
      const event = await repo.getEvent(eventId);
      if (!event) throw notFound("Event not found");
      if (event.status !== "published") throw conflict("INVALID_STATE", "Event is not published");
      const tier = await repo.getTier(tierId);
      if (!tier || tier.eventId !== eventId) throw notFound("Ticket tier not found");
      if (!(await repo.reserveSeats(tierId, quantity))) throw conflict("SOLD_OUT", "not enough tickets available");
      const booking = {
        id: newId(), reference: newReference(), userId: user, tierId, quantity,
        totalCents: tier.priceCents * quantity, status: "pending", chargeId: null,
        createdAt: nowIso(), expiresAt: new Date(clock.nowMs() + holdMs).toISOString(),
      };
      await repo.insertBooking(booking);
      return booking;
    },
    async payBooking(userId, reference, input = {}) {
      const user = requireUser(userId);
      const booking = await mustGetBooking(reference);
      mustOwn(booking, user);
      if (booking.status === "pending" && booking.expiresAt && Date.parse(booking.expiresAt) <= clock.nowMs()) {
        await expireBooking(booking);
        throw conflict("BOOKING_EXPIRED", "Booking hold has expired");
      }
      if (!canTransition(booking.status, "paid")) throw conflict("INVALID_STATE", `Cannot pay a ${booking.status} booking`);
      if (typeof input.paymentToken !== "string" || input.paymentToken.trim() === "") throw validation("paymentToken is required");
      const result = await gateway.charge({ amountCents: booking.totalCents, paymentToken: input.paymentToken.trim() });
      if (!result.ok) throw new AppError(402, "PAYMENT_DECLINED", result.message);
      const paid = await repo.transitionBooking(reference, "pending", { status: "paid", chargeId: result.charge.id, paidAt: nowIso() });
      if (!paid) throw conflict("INVALID_STATE", "Booking is no longer pending");
      return paid;
    },
    async previewCancel(userId, reference) {
      const user = requireUser(userId);
      const booking = await mustGetBooking(reference);
      mustOwn(booking, user);
      const refund = await refundPreview(booking);
      return { reference, status: booking.status, totalCents: booking.totalCents, ...refund };
    },
    async cancelBooking(userId, reference) {
      const user = requireUser(userId);
      const booking = await mustGetBooking(reference);
      mustOwn(booking, user);
      const refund = await refundPreview(booking);
      const toStatus = booking.status === "paid" && refund.refundCents > 0 ? "refunded" : "cancelled";
      if (!canTransition(booking.status, toStatus)) throw conflict("INVALID_STATE", `Cannot cancel a ${booking.status} booking`);
      const done = await repo.transitionBooking(reference, booking.status, {
        status: toStatus, cancelledAt: nowIso(), refundCents: refund.refundCents,
      });
      if (!done) throw conflict("INVALID_STATE", "Booking was already cancelled or refunded");
      if (refund.refundCents > 0) {
        const result = await gateway.refund({ chargeId: booking.chargeId, amountCents: refund.refundCents });
        if (!result.ok) throw new AppError(402, result.code, result.message);
      }
      await release(done);
      return done;
    },
    async getBooking(userId, reference) {
      const user = requireUser(userId);
      const booking = await mustGetBooking(reference);
      mustOwn(booking, user);
      return booking;
    },
    async listBookings(userId) {
      const user = requireUser(userId);
      return (await repo.listBookings()).filter((b) => b.userId === user);
    },
  };
}
