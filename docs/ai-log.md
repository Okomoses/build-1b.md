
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