import {DomainError} from "./errors.js";
import { mergeSort } from "./sorting.js"; 

function isvalidDateString(value) {
    if (typeof value !== "string" || !value.trim() || value.trim() === "") return false;
    const d = new Date(value);
    return !Number.isNaN(d.getTime());
}  

function parseBound(value, isTo) {
    if(/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return isTo 
            ? new Date(value + "T23:59:59.999Z") 
            : new Date(value + "T00:00:00.000Z");
    }
    return new Date(value);
}

export function filterEvents(summaries, criteria = {}) {

        if ( criteria.from) {
        const d = new Date(criteria.from);
        if (isNaN(d.getTime()))
            throw new DomainError("VALIDATION", "invalid 'from' date");
    }
    if ( criteria.to) {
        const d = new Date(criteria.to);
        if (isNaN(d.getTime()))
            throw new DomainError("VALIDATION", "invalid 'to' date");
    }


    const {q, city, from, to, maxPriceCents, onlyAvailable } = criteria; 

    /**if (from !== undefined && !isvalidDateString(from))
        throw new DomainError("VALlDATlON", "invalid 'from' date");
    if (to !== undefined && !isvalidDateString(to))
        throw new DomainError("VALlDATlON", "invalid 'to' date");
    if (maxPriceCents !== undefined && (!Number.isInteger(maxPriceCents) || maxPriceCents < 0))
        throw new DomainError("VALIDATION", "MaxpriceCents must be a whole number")*/

    const fromDate = from !== undefined ? parseBound(from, false) : null;
    const toDate = to !== undefined ? parseBound(to, true) : null;
    const qLower = (q || "").toLowerCase();
    const cityLower = (city || "").toLowerCase();

return summaries.filter((s) => {
    if (qLower) {
        const title = (s.title || "").toLowerCase();
        const venue = (s.venue || "").toLowerCase();
        if (!title.includes(qLower) && !venue.includes(qLower)) return false;
    }
    if (cityLower && (s.city || "").toLowerCase() !== cityLower) return false;
    if (fromDate && new Date(s.date) < fromDate) return false;
    if (toDate && new Date(s.date) > toDate) return false;
    if (maxPriceCents !== undefined){
        if (s.minPriceCents === null || s.minPriceCents === undefined) return false;
        if (s.minPriceCents > maxPriceCents) return false;
    }
    if (onlyAvailable && !(s.availableSeats > 0)) return false;
    return true;
});
}
function compareBy(sortBy){
    if (sortBy === "date") {
        return (a, b,) => {
            const diff = new Date(a.date) - new Date(b.date);
            if (diff !== 0) return diff;
            return a.title.localeCompare(b.title) || String (a.id).localeCompare(String(b.id))
        };
    }

    if (sortBy === "price") {
        return (a, b) => {
            const ap = a.minPriceCents ?? Number.POSITIVE_INFINITY;
            const bp = b.minPriceCents ?? Number.POSITIVE_INFINITY;
            if (ap !== bp) return ap - bp;
            return a.title.localeCompare(b.title) || String(a.id).localeCompare(String(b.id));
        };
    }

    if (sortBy === "availableSeats") {
        return (a, b) => {
            const diff = (b.availableSeats ?? 0) - (a.availableSeats ?? 0);
            if (diff !== 0) return diff;
            return a.title.localeCompare(b.title) || String(a.id).localeCompare(String(b.id));
        };
    }

    throw new DomainError("VALIDATION", "invalid sortBy value. Must be 'date', 'price', or 'availableSeats'");
}

export function sortEvents(summaries, sortBy = "date") {
    const compare = compareBy(sortBy);
    return mergeSort(summaries, compare);
}

export function searchEvents(summaries, criteria = {}) {
    const { sortBy = "date", ...filterCriteria} = criteria;
    const filtered = filterEvents(summaries, filterCriteria);
    return sortEvents(filtered, sortBy);
}
