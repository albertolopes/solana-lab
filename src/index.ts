import { app } from './api/server';
import { CONFIG } from './config';

import { startScheduler } from './services/scheduler';

const PORT = process.env.PORT || 3000;

async function main() {
    startScheduler(); // Start the background job
    try {
        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`Network: ${CONFIG.NETWORK}`);
            console.log(`DCA Interface accessible at http://localhost:${PORT}/api/dca`);
            // console.log(`Swagger/Docs: http://localhost:${PORT}/docs (Todo)`);
        });
    } catch (error) {
        console.error('Fatal error startup:', error);
        process.exit(1);
    }
}

main();
