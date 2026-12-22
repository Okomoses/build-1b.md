import { getEvent, createBooking, pay, joinWaitlist } from "../api.js";
import { el, formatPrice } from "../ui.js";
const id = new URLSearchParams(location.search).get("id");
const tiersBox = document.querySelector("#tiers");
const checkout = document.querySelector("#checkout");
const status = document.querySelector("#status");
let timer = null;
function tierCard(event, tier) {
  const soldOut = tier.available <= 0;
  const max = Math.min(10, tier.available);
  const qtyId = "qty-" + tier.id;
  const qty = el("input", { id: qtyId, type: "number", min: "1", max: String(max), value: "1" });
  const btn = el("button", { type: "button", text: soldOut ? "Join waitlist" : "Book" });
  if (soldOut) qty.disabled = true;
  btn.addEventListener("click", async () => {
    const quantity = Math.max(1, Math.min(max, Number(qty.value) || 1));
    qty.value = String(quantity);
    try {
      if (soldOut) {
        await joinWaitlist({ tierId: tier.id, quantity: 1 });
        status.textContent = "You are on the waitlist. Watch My tickets for an offer.";
        btn.disabled = true;
        return;
      }
      const booking = await createBooking({ eventId: event.id, tierId: tier.id, quantity });
      showCheckout(booking);
    } catch (err) { status.textContent = err.message; }
  });
  return el("article", {}, [
    el("h2", { text: tier.name }),
    el("p", { text: formatPrice(tier.priceCents) }),
    el("p", { text: soldOut ? "Sold out" : tier.available + " seat(s) left" }),
    el("label", { for: qtyId, text: "Quantity" }), qty, btn,
  ]);
}
function showCheckout(booking) {
  clearInterval(timer);
  const countdown = el("p", { role: "timer" });
  const tick = () => {
    const left = Math.max(0, Date.parse(booking.expiresAt) - Date.now());
    const s = Math.floor(left / 1000);
    countdown.textContent = "Seats held for " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    if (left <= 0) clearInterval(timer);
  };
  tick(); timer = setInterval(tick, 1000);
  const error = el("p", { role: "alert" });
  const card = el("select", { id: "card" }, [
    el("option", { value: "tok_ok", text: "Mock card - approves" }),
    el("option", { value: "tok_decline", text: "Mock card - declines" }),
  ]);
  const payBtn = el("button", { type: "button", text: "Pay " + formatPrice(booking.totalCents) });
  payBtn.addEventListener("click", async () => {
    error.textContent = "";
    try {
      const paid = await pay(booking.reference, { paymentToken: card.value });
      clearInterval(timer);
      checkout.replaceChildren(el("p", { text: "Paid. Reference " + paid.reference }));
      status.textContent = "Booking confirmed";
    } catch (err) { error.textContent = err.message; }
  });
  checkout.replaceChildren(
    el("h2", { text: "Checkout" }),
    el("p", { text: "Reference " + booking.reference + ", total " + formatPrice(booking.totalCents) }),
    countdown, error,
    el("label", { for: "card", text: "Card" }), card, payBtn);
}
async function init() {
  try {
    const event = await getEvent(id);
    document.querySelector("#title").textContent = event.title;
    document.querySelector("#meta").textContent = event.city + " - " + event.venue + " - " + event.date;
    tiersBox.replaceChildren(...event.tiers.map((t) => tierCard(event, t)));
  } catch (err) { status.textContent = err.message; }
}
init();
