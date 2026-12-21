import { openDb } from "../src/db/connection.js";
import { createSqliteRepository } from "../src/repositories/sqlite.js";
import { createEventService } from "../src/services/eventService.js";

const EVENTS = [
  { title: "Lagos Tech Fest", city: "Lagos", venue: "Eko Hotel", date: "2027-03-01", price: 500000 },
  { title: "Lagos Tech Fest", city: "Lagos", venue: "Eko Hotel", date: "2027-03-15", price: 500000 },
  { title: "Abuja Dev Summit", city: "Abuja", venue: "Transcorp Hilton", date: "2027-04-10", price: 400000 },
  { title: "Port Harcourt Tech Week", city: "Port Harcourt", venue: "Obi Wali Centre", date: "2027-05-08", price: 300000 },
];
const repo = createSqliteRepository(openDb());
const events = createEventService(repo);
const existing = new Set((await repo.listEvents()).filter((e) => e.status === "published").map((e) => e.title + "|" + e.date));
for (const { price, ...event } of EVENTS) {
  if (existing.has(event.title + "|" + event.date)) { console.log("skip", event.city, event.date); continue; }
  const ev = await events.createEvent(event);
  await events.addTier(ev.id, { name: "General", priceCents: price, capacity: 100 });
  await events.addTier(ev.id, { name: "VIP", priceCents: price * 5, capacity: 20 });
  await events.publish(ev.id);
  console.log("seeded", event.city, event.date, ev.id);
}
