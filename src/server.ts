
import "dotenv/config";

import app from "./app.js";
import connectDB from "./DB/connection.js";
import { connectRedis } from "./common/services/redis.service.js";

const PORT = Number(process.env.PORT) || 3000;

const startServer = async (): Promise<void> => {
    try {
        // Connect Database
        await connectDB();

        // Connect Redis
        await connectRedis();

        // Start Server
        app.listen(PORT, () => {
            console.log(`Server Running on Port ${PORT} 🚀`);
        });

    } catch (error: unknown) {
        if (error instanceof Error) {
            console.error("Server Startup Failed ❌", error.message);
        }

        process.exit(1);
    }
};

startServer();
