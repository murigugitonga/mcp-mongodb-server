//import process from "node:process";

import { getDatabase, closeMongoConnection } from "../src/db/client.js";

// MongoDB Atlas connectivity test

async function testConnection(): Promise<void> {
    try {
        console.log("Connectiong to MongoDB Atlas...");

        // Obtain the configured Database
        const db = await getDatabase();
        console.log("Database connection established");
        //Execute MongoDB ping command
        const result = await db.command({ping: 1});

        if (result.ok !== 1){
            throw new Error("MongoDB ping command failed.");
        }
        console.log("MongoDB ping successful!");
        console.log(`Database: ${db.databaseName}`);
        console.log("Connection test completed successfully.")
    } catch (error: unknown) {
        console.error("MongoDB test connection failed:", error);
        if (error instanceof Error) {
            console.error(error.message);
        }else{
            console.error(error);
        }
        process.exitCode = 1;
    } finally{
        // Close the db connection
        await closeMongoConnection();
        console.log("MongoDB connection closed.")
    }
}

await testConnection();