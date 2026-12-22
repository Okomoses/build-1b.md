# Status

Event ticketing app: Node http server, SQLite, vanilla JS frontend in `public/`.

Run: set `TOKEN_SECRET` and `TICKET_SECRET` (different values, see `.env.example`), then `npm start` and http://localhost:3000
Test: `npm test` (41 passing, no secrets needed)
CI: GitHub Actions runs `npm test` on push and pull request

## Build 7: auth and roles (done)

- Roles: attendee, organizer, staff. Signup takes a role; `/api/auth/signup`, `/api/auth/login`, `/api/auth/me`
- Only organizers create events, add tiers, publish, unpublish, and only on their own events (`organizerId` stored and read back from SQLite)
- Bookings are private to their owner: cross-user read, pay, cancel return 403
- Frontend: session nav with logout, role select at signup, `tickets.html` (my bookings, pay, cancel), `organizer.html` (create draft, add tier, publish, unpublish, list mine via `/api/events/mine`)
- Tests: `test/authz.test.js` covers wrong role, cross-organizer, cross-attendee, bad token
- Browser walkthrough verified by hand: organizer creates and publishes, attendee books and pays, tickets list shows it, attendee blocked from organizer page, session survives refresh

## Build 8: holds, expiry, waitlist (done)

- Pending bookings hold seats and expire; maintenance sweep releases expired holds and offers freed seats to the waitlist
- Waitlist entries move waiting -> offered -> accepted/expired, offer creates a booking
- Verified in browser and DB: sold-out tier waitlist, offer accepted, booking created

## Build 9: QR tickets, staff check-in, hardening (done)

- Paid bookings get a signed ticket token (HMAC-SHA256, payload is only reference + issued-at) rendered as a QR code on `tickets.html`, token text shown for manual entry
- `checkin.html` for staff only: event picker (short ID suffix distinguishes duplicate events), paste code or scan with camera (BarcodeDetector where supported)
- Check-in is one atomic update from paid to checked_in; duplicates rejected with first check-in time, forged/edited/wrong-event/cancelled/refunded rejected with distinct codes
- Server refuses to start without `TOKEN_SECRET` and `TICKET_SECRET`, and they must differ
- Security headers on every response (CSP script-src 'self', nosniff, no-referrer, frame deny), per-IP rate limits on login and check-in
- `docs/security-checklist.md`, `.env.example`, `.env` gitignored
- Tests: `test/build-9.test.js` covers token payload, duplicate, forgery, wrong event, simultaneous scans, rate limiter, staff-only HTTP, headers
- Browser walkthrough verified by hand: QR fits card, reference alone rejected INVALID_TICKET, full token admitted for the correct duplicate event
