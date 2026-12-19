import { newId, newReference } from "../domain/ids.js";
import { canTransition } from "../domain/bookingStateMachine.js";
import { AppError, validation, notFound, forbidden, conflict } from "../lib/errors.js";

function requireUser(userId) {
if (typeof userId !== "string" || userId.trim() ==="") { throw new  AppError(401 ,"UNAUTHORIZED", "x-user-id header is required");
}
return userId.trim();
}

export function createBookingService(repo, gateway) {
async function mustGetBooking(reference) {
const booking = await repo.getBookingByReference(reference);
if (!booking) throw notFound("Booking not found");
return booking;
}

function mustOwn(booking, userld) {
if (booking.userld !== userld) {
throw forbidden("This booking belongs to another user");
    }
}

return {
async createBookinq(userld, input = 0) {
const user = requireUser(userld);
const { eventId, tierId, quantity} = input;
if (typeof eventId !== "string" || !eventId)
throw validation("eventId is required");
if (typeof tierId !== "string" || !tierId)
throw validation("tierld is required");
if (!Number.islnteger(quantity) || quantity < 1 || quantity > 100) {
throw validation("quantity must be an integer between 1 and 100");
}

const event = await repo.getEvent(eyentId);
if (!event) throw notFound("Event not found");
if (event.status !== "published") {
throw ("Event is not published");
    }
const tier = await repo.getTier(tierId);
if (!tier || tier.eventId !== eventId) throw notFound("Ticket tier not found");
if (tier.booked + quantity > tier.capacity) {
    throw conflict("SOLD_OUT", "not enough tickets available");
}
tier.booked += quantity;
await repo.updateTier(tier);
const booking = {
id: newId(),
reference: newReference(),
userId: user, tierId, quantity,
totalCents: tier.priceCents * quantity, 
status: "pending",
charqeld: null,
createdAt: new Date().tolSOString(),
};
await repo.insertBooking(booking);
return booking;
},
async payBooking(userld, reference, input = {}) {
const user = requireUser(userld);
const booking = await mustGetBooking(reference);
mustOwn(booking, user);

if (!canTransition(booking.status,  "paid")) {
throw conflict("INVALID_STATE", `Cannot pay a ${booking.status} booking`);
}

if (typeof input.paymentToken !== "string" || input.paymentToken.trim() === ""){
throw validation("pavmentToken is required");
}

const result = await gateway.charge({
amountCents: booking.totalCents,
pavmentToken: input.paymentToken.trim(),
});

if (!result.ok) {
throw new App.Euu(402, "PAYMENT_DECLINED", result.message);
}

booking.status = "paid";
booking.chargeld = result.charge.id;
booking.paidAt = new Date().tolSOStrinq();
await repo.updateBooking(booking);
return booking;
},

async cancelBooking(userId, reference) {
const user = requireUser(userId);
const booking = await mustGetBookinq(reference);
mustOwn(booking, user);

if (!canTransition(booking.status, "cancelled")) {
throw conflict("lNVALlD_STATE", `Cannot cancel a ${booking.status} booking`);
}

const tier = await repo.getTier(booking.tierld);
if (tier) {
tier.booked = Math.max(0, tier.booked - booking.quantity);
await repo.updateTier(tier);
}

booking.status = "cancelled";
booking.cancelledAt = new Date().tolSOStrinq();
await repo.updateBooking(booking);
return booking;
},

async getBooking(userId, reference) {
const user = requireUser(userId);
const booking = await mustGetBookinq(reference);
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