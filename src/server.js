import { createApp } from "./http/app.js";
import { config } from "./config.js";
import { createSqliteRepository } from "./repositories/sqlite.js";
import { openDb } from "./db/connection.js";
import { createEventService } from "./services/eventService.js";
import { createBookingService } from "./services/bookingService.js";
import { createAuthService } from "./services/authService.js";
import { createMockPaymentGateway } from "./lib/mockPaymentGateway.js";
import { createWaitlistService } from "./services/waitlistService.js";
import { createSeatService } from "./services/seatService.js";
import { createMaintenance } from "./jobs/maintenance.js";
import { createCheckinService } from "./services/checkinService.js";
if (!process.env.TOKEN_SECRET || !process.env.TICKET_SECRET) {
  console.error("TOKEN_SECRET and TICKET_SECRET environment variables are required (see .env.example)");
  process.exit(1);
}
const repo = createSqliteRepository(openDb());
const gateway = createMockPaymentGateway();
const eventService = createEventService(repo);
const waitlistService = createWaitlistService(repo, { offerMs: config.offerMs, holdMs: config.holdMs });
const seatService = createSeatService(repo, waitlistService);
const bookingService = createBookingService(repo, gateway, { holdMs: config.holdMs, seatService });
createMaintenance({ repo, bookingService, waitlistService }).start(config.maintenanceMs);
const authService = createAuthService(repo);
const app = createApp({ eventService, bookingService, authService, waitlistService, checkinService: createCheckinService(repo) });
app.listen(config.port, () => {
console.log(`Server listening on http://localhost:${config.port}`);
});


