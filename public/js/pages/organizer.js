import { myEvents, createEvent, addTier, publishEvent, unpublishEvent, getToken, getUser } from "../api.js";
import { el, formatPrice } from "../ui.js";
const status = document.querySelector("#status");
const list = document.querySelector("#events");
const form = document.querySelector("#create-form");

async function load() {
  if (!getToken()) { location.href = "/login.html"; return; }
  if (getUser()?.role !== "organizer") { status.textContent = "Organizer role is required. Log in as an organizer."; form.hidden = true; return; }
  status.textContent = "Loading...";
  try {
    const { events } = await myEvents();
    status.textContent = events.length ? "" : "No events yet. Create a draft above.";
    list.replaceChildren(...events.map(card));
  } catch (err) { status.textContent = err.message; }
}
function action(label, fn) {
  const btn = el("button", { type: "button", text: label });
  btn.addEventListener("click", async () => {
    try { await fn(); load(); } catch (err) { status.textContent = err.message; }
  });
  return btn;
}
function card(ev) {
  const kids = [
    el("h3", { text: ev.title }),
    el("p", { text: ev.city + " - " + ev.venue + " - " + ev.date + " - " + ev.status }),
    el("p", { text: ev.tiers.length ? ev.tiers.map((t) => t.name + " " + formatPrice(t.priceCents) + " (" + t.available + " left)").join(", ") : "No tiers yet" }),
  ];
  if (ev.status === "draft") {
    const name = el("input", { placeholder: "Tier name", value: "General" });
    const price = el("input", { type: "number", min: "0", placeholder: "Price (naira)", value: "5000" });
    const cap = el("input", { type: "number", min: "1", placeholder: "Capacity", value: "50" });
    kids.push(name, price, cap,
      action("Add tier", () => addTier(ev.id, { name: name.value, priceCents: Math.round(Number(price.value) * 100), capacity: Number(cap.value) })),
      action("Publish", () => publishEvent(ev.id)));
  } else {
    kids.push(action("Unpublish", () => unpublishEvent(ev.id)));
  }
  return el("li", {}, [el("article", {}, kids)]);
}
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  status.textContent = "Creating...";
  try {
    await createEvent({ title: form.title.value, city: form.city.value, venue: form.venue.value, date: form.date.value });
    form.reset(); load();
  } catch (err) { status.textContent = err.message; }
});
load();
