import { AppError } from "../lib/errors.js";
const DAY = 24 * 60 * 60 * 1000;
export function calculateRefund({ amountCents, startsAt, now }) {
  const start = new Date(startsAt).getTime();
  const at = new Date(now).getTime();
  if (!Number.isInteger(amountCents) || amountCents < 0) throw new AppError(400, "VALIDATION", "amountCents must be a non-negative integer");
  if (Number.isNaN(start) || Number.isNaN(at)) throw new AppError(400, "VALIDATION", "startsAt and now must be valid dates");
  if (at >= start) throw new AppError(409, "EVENT_STARTED", "Event has already started");
  const msLeft = start - at;
  const percent = msLeft >= 7 * DAY ? 100 : msLeft >= 2 * DAY ? 50 : 0;
  return { percent, refundCents: Math.floor(amountCents * percent / 100) };
}
