import { listEvents, checkIn, getToken, getUser } from "../api.js";
import { el } from "../ui.js";
const status = document.querySelector("#status");
const result = document.querySelector("#result");
const eventSelect = document.querySelector("#event");
const codeBox = document.querySelector("#code");

async function init() {
  if (!getToken()) { location.href = "/login.html"; return; }
  if (getUser()?.role !== "staff") { status.textContent = "Staff account required."; return; }
  try {
    const { events } = await listEvents({});
    eventSelect.replaceChildren(...events.map((e) => el("option", { value: e.id, text: e.title + " - " + e.date + " (" + e.id.slice(-6) + ")" })));
    status.textContent = events.length ? "" : "No published events.";
  } catch (err) { status.textContent = err.message; }
}
document.querySelector("#submit").addEventListener("click", async () => {
  result.textContent = "";
  try {
    const done = await checkIn({ code: codeBox.value.trim(), eventId: eventSelect.value });
    result.textContent = "Admitted: " + done.reference + ", " + done.quantity + " ticket(s), at " + done.checkedInAt;
    codeBox.value = "";
  } catch (err) {
    result.textContent = "Rejected (" + (err.code || err.status) + "): " + err.message;
  }
});
document.querySelector("#scan").addEventListener("click", async () => {
  if (!("BarcodeDetector" in window)) {
    result.textContent = "Camera scanning is not supported in this browser. Paste the code instead.";
    return;
  }
  const video = document.querySelector("#camera");
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    video.hidden = false;
    await video.play();
    const detector = new BarcodeDetector({ formats: ["qr_code"] });
    const timer = setInterval(async () => {
      const codes = await detector.detect(video).catch(() => []);
      if (codes.length) {
        clearInterval(timer);
        codeBox.value = codes[0].rawValue;
        video.srcObject.getTracks().forEach((t) => t.stop());
        video.hidden = true;
        document.querySelector("#submit").click();
      }
    }, 300);
  } catch (err) { result.textContent = "Camera unavailable: " + err.message; }
});
init();

