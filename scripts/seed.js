import { openDb } from "../src/db/connection.js";
import { createSqliteRepository } from "../src/repositories/sqlite.js";
import { createEventService } from "../src/services/eventService.js";

const repo = createSqliteRepository(openDb());
if ((await repo.listEvents()).length > 0) {
  console.log("already seeded, skipping");
  process.exit(0);
}
const events = createEventService(repo);
const ev = await events.createEvent({ title: "Lagos Tech Fest", city: "Lagos", venue: "Eko Hotel", date: "2027-03-01" });
await events.addTier(ev.id, { name: "General", priceCents: 500000, capacity: 100 });
await events.addTier(ev.id, { name: "VIP", priceCents: 2000000, capacity: 20 });
await events.publish(ev.id);
console.log("seeded", ev.id);
