import { DomainError } from "./errors.js";

export const BOOKING_STATES = ["pending", "paid", "cancelled", "refunded", "checked_in"];
const TRANSITIONS = {
    pending: ["paid", "cancelled"],
    paid: ["checked_in", "refunded", "cancelled"],
    cancelled: [],
    refunded: [],
    checked_in: [],
}

export function canTransition(from, to) {
    if (!TRANSITIONS[from]) return false;
    return TRANSITIONS[from].includes(to);
}

export function assertTransition(from, to) {
    if (!canTransition(from, to)) {
throw new DomainError("INVALID_TRANSITION", `Cannot move booking from ${from} to ${to}`);
    }
}
