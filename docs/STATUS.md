# Status

Updated: 2026-12-21
Branch: build-6
Current build: Build 6 (Frontend wired to real API)

## Builds
- Build 1: done
- Build 2: done
- Build 3: done
- Build 4: done (Working REST API, in memory)
- Build 5: done (SQLite persistence, oversell fix)
- Build 6: done (Frontend in public/, wired to real API)

## Build 5 checklist
- [x] SQLite repository, DB_PATH env, default data.db
- [x] Schema in src/db/schema.sql
- [x] Oversell reproduced: 50/50 bookings for 1 seat
- [x] Fixed with atomic UPDATE AND sold + qty <= capacity
- [x] Oversell demo: 1 succeeded / 49 SOLD_OUT
- [x] Test: 50 simultaneous bookings, exactly 1 succeeds

## Build 6 checklist
- [x] Pages: public/index.html, public/event.html
- [x] public/js/api.js uses real fetch, x-user-id from localStorage
- [x] Removed public/js/mockData.js
- [x] Verified: list, city filter, book, pay, seats decrement
- [x] scripts/seed.js seeds Lagos x2, Abuja, Port Harcourt idempotently
- [x] Seed verified on fresh DB via DB_PATH
- [x] .gitignore ignores *.db

## Known gaps
- No My Bookings page
- No check-in or refund routes
- Booking expiry not enforced server-side
- cancelledAt returned but not persisted

Tests baseline 2026-12-21: 24 pass, 0 fail

## Next step
Build 7: My Bookings page, then booking expiry.
