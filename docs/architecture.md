
This document is the blueprint for the
whole project. Before writing any new code, check this file first. Code must follow these diagrams. If code and diagrams disagree, the code is wrong.
1. Layer Diagram
This shows who is allowed to call who.
Nothing calls upwards.

Architecture
1 . Layer diagram
flowchart TD
Routes["Routes (src/http)"] --> Services["Services (src/services)"]
Services --> Rules["Rules / Domain (src/domain)"]
Services --> Repos["Repositories (src/data)"]
Rules --> Repos


What each layer may and may not do
*Routes - 'src/http/'*
- MAY: Receive HTTP request, read URL,
headers, JSON body.
- MAY: Call ONE service function.
- MAY: Turn the result into JSON response,
e.g. or '{"error":
{"code","message"}}'.
- MAY NOT: Contain business rules.
Example: Routes must NEVER decide if a
booking can move from •pending' to 'paid'.
That decision lives in Domain.
- MAY NOT: Talk directly to the database or
files.
- WHY: If rules live in routes, every new
route can break the rule. If routes stay thin,
we can add 100 routes and the rules still
stay safe. This makes the app scalable and
stable.
*Services -
- MAY: Orchestrate a use-case. Example:
"Create booking" = check event exists,
check capacity, create booking, save it.
- MAY: Call Rules to check if something is
allowed, and call Repositories to save/load
data.
- MAY NOT: Talk directly to HTTP. Services
do not know about 'req* or 'ress.
- MAY NOT: Know how data is stored. They
just call 'repository.save()'.
- WHY: Services are the middle manager.
They keep the flow in one place, so Routes
stay simple and Rules stay pure.
*Rules / Domain - 'src/domain/'*
- MAY: Contain pure business logic only.
Example: 'bookingStateMachine.jS -
'canTransition()' and 'assertTransition()'.
- MAY: Throw 'DomainError• with a code
like 'INVALID_TRANSITION',
'NOT_FOUND', 'CONFLICT'.
- MAY NOT: Do 1/0. No HTTP, no file
reading, no database, no 'console.log' for
logic.
- MAY NOT: Depend on Routes or Services.
- WHY: Pure functions are fast, easy to
test, and reliable. Same input always gives
same output. This is why we tested all 25
booking moves and they passed 19/19.
This gives speed + reliability.
*Repositories - 'src/data/'*
- MAY: Only read and write data. Example:
'qetEventByld()', 'saveBookinq()'.
- MAY NOT: Contain business rules. They
must NOT decide if a booking is allowed.
- WHY: If we change storage later, from
memory to a real database, only this layer
changes. The rest of the app does not
break. This is scalability.
> GOLDEN RULE: Routes Services
Rules / Repos. Never backwards. Never
skip.













2. Data Model
This shows what data we have and how it
connects. One Event has many Ticket
Tiers. One Booking always belongs to one
User, one Event, and one Ticket Tier.

erDiaqram
USERS ||--o{ BOOKINGS : makes}
EVENTS ||-o{ TICKET_TIERS : has}
TICKET_TIERS ||-o{ BOOKINGS :
booked_as
EVENTS BOOKINGS : has
}
USERS {
string id
string email
}
EVENTS {
string id
string title
string status
}
TICKET_TIERS {
string id
string eventld
int priceCents
int capacity
}
BOOKINGS {
string id
string userld
string eventld
string tierld
string status
}

How to use this model
- *USERS:* A person who books. Has 'id'
and 'email'. One user can make many
bookings.
- *EVENTS:* An event like a concert. Has
'id', 'title', •status'. One event has many
ticket tiers and many bookings.
A price level for an
event. Example: VIP = 50000 cents, Regular
= 10000 cents. Has 'eventld' to know
which event it belongs to, *priceCents' for
price, •capacity' for how many tickets left.
- *BOOKINGS:* The link between them all.
Has •userld* (who), *eventld' (what event),
•tierld* (which price), •status' (pending,
paid, cancelled, etc.).
- WHY: If a Booking is missing 'tierld', we
don't know the price. If it is missing
'eventld*, we don't know the event. This
diagram stops us from saving incomplete
data. This gives reliability and efficiency -
we don't have to guess later.













3. Booking Lifecycle
This is the LAW for bookings. A booking
can only move along these arrows. No
other move is allowed.
stateDiaqram-v2

stateDiaaram-v2
[*] --> pending
pending --> paid
pending --> cancelled
paid --> checked_in
paid --> refunded
paid --> cancelled
checked_in --> [*]
refunded --> [*]
cancelled --> [*]

How to use this lifecycle
- *Start:* Every booking starts as 'pending'
'L] --> pending' means "new booking =
pending".
- *From You can only go to
•paid' (user paid) or 'cancelled' (user
changed mind). You CANNOT go straight to
•checked_in• or 'refunded' because you
have not paid yet.
- *From You can go to
(user arrived at event), *refunded* (money
returned), or 'cancelled' (booking cancelled
after payment).
- *Final states:* 'cancelled', •refunded',
'checked_in' have arrows to only. '1*1'
means END. Nothing leaves them. A
cancelled booking can NEVER become paid
again. You must create a new booking.
- *In code:* This diagram is exactly •src/
domain/bookingStateMachine.jS.
'canTransition(from, toy checks this
diagram. 'assertTransition(from, to)'
throws
if you try an illegal move.
- WHY: This protects money and trust.
Without this law, a bug could let someone
check in without paying, or pay twice for a
cancelled booking. With this law, illegal
moves are refused by tests, not by luck.
This gives stability + reliability.





1 . Layer diagram
flowchart TD
Routes["Routes (src/http)"] --> Services["Services (src/services)"]
Services --> Rules["Rules / Domain (src/domain)"]
Services --> Repos["Repositories (src/data)"]
Rules --> Repos

erDiaqram
USERS ||--o{ BOOKINGS : makes}
EVENTS ||-o{ TICKET_TIERS : has}
TICKET_TIERS ||-o{ BOOKINGS :
booked_as
EVENTS BOOKINGS : has
} USERS {
string id
string email
} EVENTS {
string id
string title
string status
} TICKET_TIERS {
string id
string eventld
int priceCents
int capacity
} BOOKINGS {
string id
string userld
string eventld
string tierld
string status
}

stateDiaaram-v2
[*] --> pending
pending --> paid
pending --> cancelled
paid --> checked_in
paid --> refunded
paid --> cancelled
checked_in --> [*]
refunded --> [*]
cancelled --> [*]