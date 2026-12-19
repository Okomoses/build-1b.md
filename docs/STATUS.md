
Status
Updated:2026-12-19
Branch: build-4
Current build: Build 4 (Working REST API, in
memory)

Builds
• Build 1: done
• Build 2: done
• Build 3: done
• Build 4: in progress

Build 4 checklist
e src/repositories/memory.js
src/services/eventServices.js (name
differs from spec, see BUGS-002)
e src/services/bookingServices.js (name
differs from spec, see BUGS-002)
e src/lib/mockPaymentGateway.js
• [?] Routes: POST events, POST tiers,
publish, GET events,
POST bookings, pay, cancel (not yet
verified one by one)
O
docs/api-examples.md
O
API tests in npm test

Next step
Verify each Build 4 route, then write
api-examples.md and API tests.