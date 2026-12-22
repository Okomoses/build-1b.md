import { listBookings, cancelBooking, cancelPreview, pay, getToken, listWaitlist, acceptOffer } from "../api.js";
import { el, formatPrice } from "../ui.js";
const status = document.querySelector("#status");
const list = document.querySelector("#bookings");
const waitlistBox = document.querySelector("#waitlist");
let timers = [];

async function load() {
  if (!getToken()) { location.href = "/login.html"; return; }
  timers.forEach(clearInterval); timers = [];
  try {
    const [{ bookings }, { entries }] = await Promise.all([listBookings(), listWaitlist()]);
    status.textContent = bookings.length ? "" : "No tickets yet. Browse events to book.";
    list.replaceChildren(...bookings.map(card));
    const active = entries.filter((e) => ["waiting", "offered"].includes(e.status));
    waitlistBox.replaceChildren(...(active.length ? active.map(waitCard) : [el("li", {}, [el("p", { text: "Not on any waitlist." })])]));
  } catch (err) {
    status.textContent = err.status === 401 ? "Session expired, please log in again." : err.message;
  }
}
function card(b) {
  const kids = [
    el("h2", { text: b.reference }),
    el("p", { text: b.quantity + " ticket(s), " + formatPrice(b.totalCents) + ", " + b.status }),
  ];
  if (b.refundCents) kids.push(el("p", { text: "Refunded " + formatPrice(b.refundCents) }));
  if (b.ticketToken) kids.push(qrCard(b));
  if (b.status === "pending") {
    const payBtn = el("button", { type: "button", text: "Pay (mock card)" });
    payBtn.addEventListener("click", async () => {
      try { await pay(b.reference, { paymentToken: "tok_ok" }); load(); }
      catch (err) { status.textContent = err.message; }
    });
    kids.push(payBtn);
  }
  if (["pending", "paid"].includes(b.status)) {
    const note = el("p", { role: "status" });
    const cancelBtn = el("button", { type: "button", text: "Cancel booking" });
    let confirmed = false;
    cancelBtn.addEventListener("click", async () => {
      try {
        if (!confirmed) {
          const preview = await cancelPreview(b.reference);
          note.textContent = preview.refundCents > 0
            ? "You will be refunded " + formatPrice(preview.refundCents) + " (" + preview.percent + "%). Click again to confirm."
            : "No refund for this booking. Click again to confirm cancel.";
          cancelBtn.textContent = "Confirm cancel";
          confirmed = true;
          return;
        }
        await cancelBooking(b.reference);
        load();
      } catch (err) { status.textContent = err.message; }
    });
    kids.push(note, cancelBtn);
  }
  return el("li", {}, [el("article", {}, kids)]);
}
function waitCard(entry) {
  const kids = [el("h3", { text: "Waitlist: " + entry.status }), el("p", { text: entry.quantity + " ticket(s)" })];
  if (entry.status === "offered") {
    const countdown = el("p", { role: "timer" });
    const tick = () => {
      const left = Math.max(0, Date.parse(entry.offerExpiresAt) - Date.now());
      const s = Math.floor(left / 1000);
      countdown.textContent = "Offer expires in " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
      if (left <= 0) load();
    };
    tick();
    timers.push(setInterval(tick, 1000));
    const acceptBtn = el("button", { type: "button", text: "Accept offer" });
    acceptBtn.addEventListener("click", async () => {
      try {
        const booking = await acceptOffer(entry.id);
        status.textContent = "Offer accepted. Pay booking " + booking.reference + " before its hold expires.";
        load();
      } catch (err) { status.textContent = err.message; load(); }
    });
    kids.push(countdown, acceptBtn);
  }
  return el("li", {}, [el("article", {}, kids)]);
}
function qrCard(b) {
  const qr = qrcode(0, "M");
  qr.addData(b.ticketToken);
  qr.make();
  const count = qr.getModuleCount();
  const scale = 6, margin = 4;
  const size = (count + margin * 2) * scale;
  const canvas = el("canvas", { width: String(size), height: String(size), role: "img", "aria-label": "QR code for booking " + b.reference });
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#000";
  for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) {
    if (qr.isDark(r, c)) ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
  }
  const label = b.status === "checked_in" ? "Checked in at " + b.checkedInAt : "Show this code at the door";
  return el("div", {}, [el("p", { text: label }), canvas, el("p", {}, [el("code", { text: b.ticketToken })])]);
}
load();
