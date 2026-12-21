import { listEvents } from "../api.js";
import { el, formatPrice } from "../ui.js";
const form = document.querySelector("#filters");
const list = document.querySelector("#events");
const status = document.querySelector("#status");
async function render() {
  const data = new FormData(form);
  const max = data.get("maxPrice");
  const { events } = await listEvents({
    q: data.get("q"), city: data.get("city"), sort: data.get("sort"),
    maxPriceCents: max === "" ? null : Number(max) * 100,
  });
  list.replaceChildren();
  status.textContent = events.length + " event(s) found";
  for (const e of events) {
    const min = Math.min(...e.tiers.map((t) => t.priceCents), Infinity);
    list.append(el("li", {}, [
      el("a", { href: "/event.html?id=" + encodeURIComponent(e.id), text: e.title }),
      el("p", { text: e.city + " - " + e.venue + " - " + e.date }),
      el("p", { text: min === Infinity ? "No tickets" : "From " + formatPrice(min) }),
    ]));
  }
}
form.addEventListener("submit", (ev) => { ev.preventDefault(); render(); });
render();
