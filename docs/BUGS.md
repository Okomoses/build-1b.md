
Bugs

BUG-OOI : POST /api/events returns 400

Date: 2026-12-19
• Symptom: 400 when posting title, venue, startsAt
• Cause: unknown yet. Suspects: missing city, wrong date field name, missing x-user-id header
• Fix: pending
• Status: open

BUG-002: Service filenames differ from spec

• Date: 2026-12-19
• Symptom: eventServices.js / bookingServices.js, spec says
eventService.js / bookingService.js (singular)
• Cause: created with plural names
• Fix: pending, check imports first
• Status: opencls
