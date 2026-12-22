# Status

Event ticketing app: Node http server, SQLite, vanilla JS frontend in `public/`.

Run: `npm start` then http://localhost:3000
Test: `npm test` (28 passing)

## Build 7: auth and roles (done)

- Roles: attendee, organizer, staff. Signup takes a role; `/api/auth/signup`, `/api/auth/login`, `/api/auth/me`
- Only organizers create events, add tiers, publish, unpublish, and only on their own events (`organizerId` stored and read back from SQLite)
- Bookings are private to their owner: cross-user read, pay, cancel return 403
- Frontend: session nav with logout, role select at signup, `tickets.html` (my bookings, pay, cancel), `organizer.html` (create draft, add tier, publish, unpublish, list mine via `/api/events/mine`)
- Tests: `test/authz.test.js` covers wrong role, cross-organizer, cross-attendee, bad token
- Browser walkthrough verified by hand: organizer creates and publishes, attendee books and pays, tickets list shows it, attendee blocked from organizer page, session survives refresh
