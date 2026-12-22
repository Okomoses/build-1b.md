import { getToken, getUser, logout, me } from "./api.js";
import { el } from "./ui.js";

export async function currentUser() {
  if (!getToken()) return null;
  try {
    const { user } = await me();
    localStorage.setItem("authUser", JSON.stringify(user));
    return user;
  } catch {
    logout();
    return null;
  }
}

export async function renderNav() {
  const nav = document.querySelector("#nav");
  if (!nav) return;
  const user = await currentUser();
  if (!user) {
    nav.replaceChildren(el("a", { href: "/login.html", text: "Login" }));
    return;
  }
  const links = [el("a", { href: "/tickets.html", text: "My tickets" })];
  if (user.role === "organizer") links.push(el("a", { href: "/organizer.html", text: "Organizer" }));
  if (user.role === "staff") links.push(el("a", { href: "/checkin.html", text: "Check-in" }));
  const out = el("button", { type: "button", text: "Logout" });
  out.addEventListener("click", () => { logout(); location.href = "/"; });
  nav.replaceChildren(el("span", { text: user.email + " (" + user.role + ") " }), ...links, out);
}

renderNav();
