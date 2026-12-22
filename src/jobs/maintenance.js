import { systemClock } from "../lib/clock.js";

export function createMaintenance({ repo, bookingService, waitlistService, clock = systemClock }) {
  async function runOnce() {
    let expiredBookings = 0;
    for (const booking of await repo.listBookings()) {
      if (booking.status !== "pending") continue;
      const deadline = booking.expiresAt ? Date.parse(booking.expiresAt) : NaN;
      if (Number.isNaN(deadline) || deadline > clock.nowMs()) continue;
      if (await bookingService.expireBooking(booking)) expiredBookings++;
    }
    const expiredOffers = waitlistService ? await waitlistService.expireOffers() : 0;
    return { expiredBookings, expiredOffers };
  }
  return {
    runOnce,
    start(intervalMs) {
      const timer = setInterval(() => { runOnce().catch((e) => console.error("maintenance", e)); }, intervalMs);
      timer.unref?.();
      return timer;
    },
  };
}
