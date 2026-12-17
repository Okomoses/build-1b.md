import { createApp } from "./http/app.js"; 
import { config } from "./config.js";


//const PORT = process.env.PORT || 3000;
const server = createApp();
const PORT = config.port;

server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
})