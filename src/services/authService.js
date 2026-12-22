import { newId } from "../domain/ids.js";
import { AppError, validation, conflict } from "../lib/errors.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { signToken } from "../lib/token.js";

const publicUser = (u) => ({ id: u.id, email: u.email, role: u.role, createdAt: u.createdAt });
const issueToken = (u) => signToken({ sub: u.id, email: u.email, role: u.role });

export function createAuthService(repo) {
  return {
    async register(input = {}) {
      const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
      const password = input.password;
      const role = input.role ?? "attendee";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw validation("A valid email is required");
      if (typeof password !== "string" || password.length < 8) throw validation("Password must be at least 8 characters");
      if (!["attendee", "organizer", "staff"].includes(role)) throw validation("Role must be attendee, organizer or staff");
      if (await repo.getUserByEmail(email)) throw conflict("EMAIL_TAKEN", "Email is already registered");
      const user = { id: newId(), email, passwordHash: await hashPassword(password), role, createdAt: new Date().toISOString() };
      await repo.insertUser(user);
      return { user: publicUser(user), token: issueToken(user) };
    },
    async me(userId) {
      const user = await repo.getUserById(userId);
      if (!user) throw new AppError(401, "UNAUTHENTICATED", "Invalid or expired token");
      return { user: publicUser(user) };
    },
    async login(input = {}) {
      const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
      const password = typeof input.password === "string" ? input.password : "";
      const user = email ? await repo.getUserByEmail(email) : null;
      if (!user || !(await verifyPassword(password, user.passwordHash))) {
        throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
      }
      return { user: publicUser(user), token: issueToken(user) };
    },
  };
}