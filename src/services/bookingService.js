import { newId, newReference } from "../domain/ids.js";
import { canTransition } from "../domain/bookingStateMachine.js";
import { AppError, validation, notFound, forbidden, conflict } from "../lib/errors.js";
function requireUser(userId) {
if (typeof userId !== "string" || userId.trim() ==="") { 
throw new AppError(401, "UNAUTHENTICATED", "Authentication is required");
}
return userId.trim();
}
export function createBookingService(repo, gateway) {
async function mustGetBooking(reference) {
const booking = await repo.getBookingByReference(reference);
if (!booking) throw notFound("Booking not found");
return booking;
}

function mustOwn(booking, userId) {
if (booking.userId !== userId) {
throw forbidden("This booking belongs to another user");
    }
}
return {
async createBooking(userId, input = {}) {
const user = requireUser(userId);
const { eventId, tierId, quantity} = input;
if (typeof eventId !== "string" || !eventId)
throw validation("eventId is required");
if (typeof tierId !== "string" || !tierId)
throw validation("tierId is required");
if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
throw validation("quantity must be an integer between 1 and 100");
}
const event = await repo.getEvent(eventId);
if (!event) throw notFound("Event not found");
if (event.status !== "published") {
throw conflict("INVALID_STATE", "Event is not published");
    }
const tier = await repo.getTier(tierId);
if (!tier || tier.eventId !== eventId) throw notFound("Ticket tier not found");
if (!(await repo.reserveSeats(tierId, quantity))) throw conflict("SOLD_OUT", "not enough tickets available");
const booking = {
id: newId(),
reference: newReference(),
userId: user, tierId, quantity,
totalCents: tier.priceCents * quantity, 
status: "pending",
chargeId: null,
createdAt: new Date().toISOString(),
 expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
};
await repo.insertBooking(booking);
return booking;
},
async payBooking(userId, reference, input = {}) {
const user = requireUser(userId);
const booking = await mustGetBooking(reference);
mustOwn(booking, user);

if (booking.status === "pending" && Date.parse(booking.expiresAt) <= Date.now()) {
await repo.releaseSeats(booking.tierId, booking.quantity);
booking.status = "cancelled";
booking.cancelledAt = new Date().toISOString();
await repo.updateBooking(booking);
throw conflict("EXPIRED", "Booking hold has expired");
}if (!canTransition(booking.status,  "paid")) {
throw conflict("INVALID_STATE", `Cannot pay a ${booking.status} booking`);
}

if (typeof input.paymentToken !== "string" || input.paymentToken.trim() === ""){
throw validation("paymentToken is required");
}

const result = await gateway.charge({
amountCents: booking.totalCents,
paymentToken: input.paymentToken.trim(),
});

if (!result.ok) {
throw new AppError(402, "PAYMENT_DECLINED", result.message);
}

booking.status = "paid";
booking.chargeId = result.charge.id;
booking.paidAt = new Date().toISOString();
await repo.updateBooking(booking);
return booking;
},

async cancelBooking(userId, reference) {
const user = requireUser(userId);
const booking = await mustGetBooking(reference);
mustOwn(booking, user);

if (!canTransition(booking.status, "cancelled")) {
throw conflict("INVALID_STATE", `Cannot cancel a ${booking.status} booking`);
}

await repo.releaseSeats(booking.tierId, booking.quantity);

booking.status = "cancelled";
booking.cancelledAt = new Date().toISOString();
await repo.updateBooking(booking);
return booking;
},

async getBooking(userId, reference) {
const user = requireUser(userId);
const booking = await mustGetBooking(reference);
mustOwn(booking, user);
return booking;
},

async listBookings(userId) {
const user = requireUser(userId);
const all = await repo.listBookings();
return all.filter((b) => b.userId === user);
        },
    };
}



