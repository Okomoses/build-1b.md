import { createApp } from "./http/app.js";
import { config } from "./config.js";
import { createMemoryRepository} from "./repositories/memory.js";
import { createEventService } from "./services/eventService.js";
import { createBookingService } from "./services/bookingService.js";
import { createMockPaymentGateway } from "./lib/mockPaymentGateway.js";
const repo = createMemoryRepository();
const gateway = createMockPaymentGateway();
const eventService = createEventService(repo);
const bookingService = createBookingService(repo, gateway);
const app = createApp({eventService, bookingService });
app.listen(config.port, () => {
console.log(`Server listening on http://localhost:${config.port}`);
});
