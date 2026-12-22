import { listBookings, cancelBooking, pay, getToken } from "../api.js";
import { el, formatPrice } from "../ui.js";
const status = document.querySelector("#status");
const list = document.querySelector("#bookings");

async function load() {
  if (!getToken()) { location.href = "/login.html"; return; }
  status.textContent = "Loading...";
  try {
    const { bookings } = await listBookings();
    status.textContent = bookings.length ? "" : "No tickets yet. Browse events to book.";
    list.replaceChildren(...bookings.map(card));
  } catch (err) {
    status.textContent = err.status === 401 ? "Session expired, please log in again." : err.message;
  }
}
function card(b) {
  const kids = [
    el("h2", { text: b.reference }),
    el("p", { text: b.quantity + " ticket(s), " + formatPrice(b.totalCents) + ", " + b.status }),
  ];
  if (b.status === "pending") {
    const payBtn = el("button", { type: "button", text: "Pay (mock card)" });
    payBtn.addEventListener("click", async () => {
      try { await pay(b.reference, { paymentToken: "tok_ok" }); load(); }
      catch (err) { status.textContent = err.message; }
    });
    const cancelBtn = el("button", { type: "button", text: "Cancel" });
    cancelBtn.addEventListener("click", async () => {
      try { await cancelBooking(b.reference); load(); }
      catch (err) { status.textContent = err.message; }
    });
    kids.push(payBtn, cancelBtn);
  }
  return el("li", {}, [el("article", {}, kids)]);
}
load();
