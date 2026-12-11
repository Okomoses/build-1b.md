import { createStore, createEvent, addTier} from "../src/domain/inventory.js";
const store = createStore();
const event = createEvent(store, {
    title: "Lagos Tech Fest",
    city: "Lagos",
    venue: "Landmark Centre",
    date: "2026-12-20T18:00:00.0002",
})
console.log("Created:", event.title, event.city,
event.status);
const tier = addTier(store, event.id, { 
name: "General",
priceCents: 5000,
capacity: 100,
});
console.log("Tier added:", tier.name, tier.priceCents, tier.sold);
console.log("SUCCESS - Build 2 Step 1  works");