import { createApp } from "./http/app.js";
import { config } from "./config.js";
import { createMemoryRepository} from "./repositories/memory.js";
import { createEventService } from "./services/eventServices.js";
import { createBookingService } from "./services/bookingServices.js";
import { createMockPaymentGateway } from "./lib/mockPaymentGateway.js";
const repo = createMemoryRepository();
const gateway = createMockPaymentGateway();
const eventService = createEventService(repo);
const bookingService = createBookingService(repo, gateway);
const app = createApp({eventService, bookingService });
app.listen(config.port, () => {
console.log(`Server listening on http://localhost:${config.port}`);
});


































/**import { createApp } from "./http/app.js"; 
import { config } from "./config.js";


//const PORT = process.env.PORT || 3000;
const server = createApp();
const PORT = config.port;

server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
}) */