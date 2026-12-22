import { randomUUID } from "node:crypto";
import { validation, notFound, conflict, forbidden } from "../lib/errors.js";

function requireString(value, field, max = 200) {

    if (typeof value !== "string" || value.trim() === "") {
        throw validation(`${field} is required`);
    }
    if (value.trim().length > max) throw validation(`${field} is too long`);
return value.trim();
}

function requireInt(value, field, min) {
        if (!Number.isInteger(value) || value < min) {
            throw validation(`${field} must be an integer >= ${min}`);
        }
return value;
    }

export function createEventService(repo) {
    async function mustGetEvent(id) {
        const event = await repo.getEvent(id);
        if (!event) throw notFound("Event not found");
return event;
    }

    function mustOwnEvent(event, organizerId) {
        if (organizerId !== null && event.organizerId !== organizerId) {
            throw forbidden("This event belongs to another organizer");
        }
    }

    async function view(event) {
        const tiers = await repo.listTiersByEvent(event.id);
        return {
            ...event,
            tiers: tiers.map((t) => ({ ...t, available: t.capacity - t.booked })),
        };
    }

return {
    async createEvent(input = {}, organizerId = null) {
        const title = requireString(input.title, "title");
        const city = requireString(input.city,"city", 100);
        const venue = requireString(input.venue, "venue");
        const date = requireString(input.date, "date", 50);
            if (Number.isNaN(Date.parse(date))) throw validation("date must be a valid date");

        const event = {
            id: `evt_${randomUUID()}`, title, city, venue, date,
            status: "draft", organizerId,
            createdAt: new Date().toISOString(),
        };
    await repo.insertEvent(event);
    return view(event);
    },

    async addTier(eventId, input = {}, organizerId = null) {
        const event = await mustGetEvent(eventId);
        mustOwnEvent(event, organizerId);
            if (event.status !== "draft") {
                throw conflict("INVALID_STATE", "Tiers can only be added to a draft event");
            }
        const tier = {
            id: `tier_${randomUUID()}`, eventId,
            name: requireString(input.name, "name", 100),
            priceCents: requireInt(input.priceCents, "priceCents", 0),
            capacity: requireInt(input.capacity, "capacity", 1),
            booked: 0,
        };
        await repo.insertTier(tier);
        return { ...tier, available: tier.capacity };
    },

    async publish(eventId, organizerId = null) {
        const event = await mustGetEvent(eventId);
        mustOwnEvent(event, organizerId);
            if (event.status === "published") {
                throw conflict("INVALID_STATE", "Event is already published");
            }
        const tiers = await repo.listTiersByEvent(eventId);
            if (tiers.length === 0) {
                throw conflict("INVALID_STATE", "Add at least one ticket tier before publishing");
            }
        event.status = "published";
        await repo.updateEvent(event);
        return view(event);
    },
    async unpublish(eventId, organizerId = null) {
        const event = await mustGetEvent(eventId);
        mustOwnEvent(event, organizerId);
            if (event.status !== "published") { 
                throw conflict("INVALID_STATE", "Only a published event can be unpublished");
            }
        event.status = "draft";
        await repo.updateEvent(event);
        return view(event);
    },
    async listMine(organizerId) {
        const all = await repo.listEvents();
        return Promise.all(all.filter((e) => e.organizerId === organizerId).map(view));
    },
    async getEvent(eventId) {
        return view(await mustGetEvent(eventId));
    },
    async searchEvents(query = {}) {
        const { q, city, from, to, sort = "date" } = query;
            if (from && Number.isNaN(Date.parse(from))) throw validation("from must be a valid date");
            if (to && Number.isNaN(Date.parse(to))) throw validation("to must be a valid date");
            if (from && to && Date.parse(from) > Date.parse(to)) {
                throw validation("from must be before to");
            }
            if (!["date", "-date", "price", "-price"].includes(sort)) {
                throw validation("sort must be date, -date, price or -price");
            }
        let events = (await repo.listEvents()).filter((e) => e.status === "published");
            if (q) {
                const needle = String(q).toLowerCase();
                events = events.filter((e) => [e.title, e.city, e.venue].some((f) => f.toLowerCase().includes(needle)));
            }
            if (city) {
                events = events.filter((e) => e.city.toLowerCase() === String(city).toLowerCase());
            }
        if (from) events = events.filter((e) => Date.parse(e.date) >= Date.parse(from));
        if (to) events = events.filter((e) => Date.parse(e.date) <= Date.parse(to));

        const views = [];
            for (const event of events) views.push(await view(event));

        const minPrice = (e) => Math.min(...e.tiers.map((t) => t.priceCents), Infinity);
        views.sort((a, b) => {
            if (sort === "date") return Date.parse(a.date) - Date.parse(b.date);
            if (sort === "-date") return Date.parse(b.date) - Date.parse(a.date);
            if (sort === "price") return minPrice(a) -minPrice(b);
        
            return minPrice(b) - minPrice(a);
        });
        return views;
    },
};
}
