
A1 log
Build 4 2026-12-19,
• Wrong: A1 tested POST /api/events
without city and without
x-user-id, and guessed the date field name.
• Cause: working without the build spec
in hand.
• Fix: Builds 1-4 transcribed into chat as text.

• Wrong: commit a26e17e message
says "docs: update STATE, BUGS,
ai-log" but contains only src files.
• Cause: message written before files
were created.
• Fix: created STATUS.md, BUGS.md,
ai-loa.md for real.
Build 5: oversell reproduced 50/50 for 1 seat (lost updates, CHECK never fired), fixed with atomic UPDATE ... AND sold + ? <= capacity, demo now 1 succeeded / 49 SOLD_OUT. Notes: column sold mapped to booked; users table id-only, insert-or-ignore on booking; cancelledAt is returned but not persisted (pre-existing, out of Build 5 scope).

Build 5 expanded, 2026-12-20:
- Wrong: reserveSeats read booked, checked capacity in JS, then wrote back. 50 simultaneous bookings for 1 seat all succeeded.
- Cause: lost updates. Every request read sold=0 before any wrote, so the CHECK constraint never fired.
- Fix: single atomic UPDATE ticket_tiers SET sold = sold + ? WHERE id = ? AND sold + ? <= capacity, success is changes > 0. Demo now 1 succeeded / 49 SOLD_OUT, regression test added.
- Wrong: DB column is sold, domain field is booked, easy to mix up in SQL.
- Fix: mapping kept only in toTier in src/repositories/sqlite.js.
- Wrong: bookings reference users(id) but no user rows existed, insert failed on foreign key.
- Fix: INSERT OR IGNORE INTO users on booking. Temporary: real users arrive in Build 7.
- Found, not fixed: cancelledAt and expiresAt returned by bookingService but not persisted in SQLite.

Build 6, 2026-12-20:
- Wrong: frontend looked finished but public/js/api.js served mockData.js: fake evt_1, 60 seats, VIP sold out, regardless of backend.
- Cause: mock left in place after pages were built, nothing failed loudly.
- Fix: rewired api.js to real fetch against /api with x-user-id from localStorage, deleted mockData.js, verified list, city filter, book, pay, seats decrement in browser. Commit 058a178.
- Wrong: seed script would duplicate events on every run.
- Fix: skip if title+date already published, verified on fresh DB via DB_PATH: first run seeds 4, second run skips 4. Commit e95e3c3.
- Wrong: data.db was not ignored, risk of committing the database.
- Fix: .gitignore ignores *.db.
- Wrong: STATUS.md not updated for Builds 5 and 6, still said Build 4.
- Fix: rewrote 2026-12-21, commit 006c1eb. Lesson: update STATUS in the same commit that finishes a build.

Build 7 step 1, 2026-12-21:
- Wrong: pasting a long here-string plus git commands in one block crashed PSReadLine and merged lines into "utf8git", STATUS.md was not written.
- Cause: console buffer bug on long multi-line paste.
- Fix: one file per paste, commit separately, verify with git diff first.
- Spec conflict: S13 says another attendee's booking gives FORBIDDEN, AI prompt says NOT_FOUND. Decision pending before guards step.

Build 9, 2026-12-22:
- Wrong: AI edit script replaced the first "load();" in tickets.js (inside the pay button handler) instead of the final one, so the QR renderer was nested inside a click handler and invisible to the card code. node --check still passed because it was syntactically valid.
- Cause: string replace hits the first match; the file had several identical lines.
- Fix: moved the function to top level by extracting the block, verified line numbers with Select-String. Lesson: anchor edits on unique context, and syntax checks do not prove scope.
- Wrong: tests passed locally only because TOKEN_SECRET was set in the terminal; in a clean shell 2 tests failed. Would have failed first CI run.
- Fix: test files set their own throwaway secrets.
- Wrong: first CI run failed in 16s with MODULE_NOT_FOUND, 0 tests run. "node --test test/" works on Windows but Linux Node treats test/ as a module path.
- Fix: test script is now plain "node --test" with auto-discovery. Lesson: green locally on Windows proves nothing about Linux paths; CI earned its keep on day one.
- Correction: plain node --test auto-discovered a stray demo-test.mjs locally and failed. Final script: node --test with quoted test/*.test.js glob, expanded by Node on both platforms.
