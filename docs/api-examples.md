# API examples

Base: http://localhost:3000
Bookings need header: x-user-id: user1

## Health
GET /health
-> 200 { "status": "ok" }

## Create event
POST /api/events
{ "title": "Lagos Tech Fest", "city": "Lagos", "venue": "Eko Hotel", "date": "2027-03-15" }
-> 201 event with id, status "draft"
Note: field is "date", not "startsAt". "city" is required.

## Add tier (draft only)
POST /api/events/:id/tiers
{ "name": "General", "priceCents": 500000, "capacity": 100 }
-> 201 tier with id

## Publish / unpublish
POST /api/events/:id/publish   -> 200, status "published"
POST /api/events/:id/unpublish -> 200, status "draft"

## List and get events
GET /api/events        -> 200 { "events": [...] } published only
GET /api/events/:id    -> 200 event, or 404 NOT_FOUND

## Create booking
POST /api/bookings   (x-user-id required)
{ "eventId": "...", "tierId": "...", "quantity": 2 }
-> 201 booking: reference, status "pending", totalCents

## Pay
POST /api/bookings/:reference/pay
{ "paymentToken": "tok_ok" }
-> 200 status "paid", chargeId set
Token "tok_decline" declines.

## Get one / list mine
GET /api/bookings/:reference -> 200 booking
GET /api/bookings            -> 200 { "bookings": [...] }

## Cancel
POST /api/bookings/:reference/cancel -> 200 status "cancelled"

## Errors
{ "error": { "code": "...", "message": "..." } }
400 VALIDATION, 404 NOT_FOUND, 409 INVALID_STATE / SOLD_OUT
