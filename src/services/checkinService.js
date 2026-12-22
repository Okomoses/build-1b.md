import { AppError } from "../lib/errors.js";
import { verifyTicketToken } from "../lib/ticketToken.js";
import { systemClock } from "../lib/clock.js";

export function createCheckinService(repo, { secret, clock = systemClock } = {}) {
  return {
    async checkIn({ code, eventId } = {}) {
      if (!eventId) throw new AppError(400, "VALIDATION", "eventId is required");
      const { ref } = verifyTicketToken(code, { secret });
      const booking = await repo.getBookingByReference(ref);
      if (!booking) throw new AppError(400, "INVALID_TICKET", "Ticket code is invalid");
      const tier = await repo.getTier(booking.tierId);
      if (!tier || tier.eventId !== eventId) {
        throw new AppError(400, "WRONG_EVENT", "This ticket is for a different event");
      }
      const checkedInAt = clock.now().toISOString();
      const done = await repo.checkInBooking(ref, checkedInAt);
      if (done) return { reference: ref, status: "checked_in", checkedInAt, quantity: done.quantity };
      const current = await repo.getBookingByReference(ref);
      if (current.status === "checked_in") {
        const err = new AppError(409, "DUPLICATE_CHECKIN", "Already checked in at " + current.checkedInAt);
        err.checkedInAt = current.checkedInAt;
        throw err;
      }
      throw new AppError(409, "BOOKING_NOT_PAID", "Booking is " + current.status + " and cannot be checked in");
    },
  };
}
