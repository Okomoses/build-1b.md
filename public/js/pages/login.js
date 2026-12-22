import { login, register } from "../api.js";
const form = document.querySelector("#auth-form");
const status = document.querySelector("#status");
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const mode = e.submitter?.dataset.mode || "login";
  const body = { email: form.email.value.trim(), password: form.password.value };
  status.textContent = mode === "register" ? "Registering..." : "Logging in...";
  try {
    const result = mode === "register" ? await register(body) : await login(body);
    status.textContent = "Signed in as " + result.user.email;
    location.href = "/";
  } catch (err) {
    status.textContent = err.message;
  }
});
