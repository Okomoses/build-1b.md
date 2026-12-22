# Security checklist

## Secrets
- TOKEN_SECRET signs login tokens, TICKET_SECRET signs ticket QR codes. They must differ; the server refuses to start without both and ticket signing rejects reuse of the login secret.
- No secret has a default value in code. Real values live only in environment variables; .env is gitignored, .env.example holds names only.
- Tests set their own throwaway secrets, so CI needs no real secret.

## Tickets and check-in
- QR payload contains only booking reference and issued-at: no name, email, or price.
- HMAC-SHA256 signature compared with timingSafeEqual, so edited or forged codes are INVALID_TICKET.
- Check-in is one atomic UPDATE ... WHERE status='paid', so simultaneous scans admit exactly one; duplicates report the first check-in time.
- Cancelled, refunded, pending, and wrong-event tickets are rejected. Only the staff role can check in (attendee gets FORBIDDEN).

## Web basics
- Content-Security-Policy: default-src 'self', script-src 'self' (no inline scripts), object-src 'none', frame-ancestors 'none'.
- X-Content-Type-Options: nosniff, Referrer-Policy: no-referrer, X-Frame-Options: DENY on every response.
- Rate limits per IP: login 20/min, check-in 60/min, then 429 RATE_LIMITED.
- Passwords are salted hashes (never stored plain); ownership guards return NOT_FOUND for other users' bookings.
- Static file serving rejects paths escaping public/.

## Known limits (demo scope)
- Rate limiting is in-memory per process and keyed by IP only.
- Anyone can self-register as staff; a real deployment would provision staff accounts.
- Mock payment gateway; no real card data ever touches the app.
