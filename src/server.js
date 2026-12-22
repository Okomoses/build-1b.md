import { createApp } from "./http/app.js";
import { config } from "./config.js";
import { createSqliteRepository } from "./repositories/sqlite.js";
import { openDb } from "./db/connection.js";
import { createEventService } from "./services/eventService.js";
import { createBookingService } from "./services/bookingService.js";
import { createAuthService } from "./services/authService.js";
import { createMockPaymentGateway } from "./lib/mockPaymentGateway.js";
const repo = createSqliteRepository(openDb());
const gateway = createMockPaymentGateway();
const eventService = createEventService(repo);
const bookingService = createBookingService(repo, gateway);
const authService = createAuthService(repo);
const app = createApp({eventService, bookingService, authService });
app.listen(config.port, () => {
console.log(`Server listening on http://localhost:${config.port}`);
});


