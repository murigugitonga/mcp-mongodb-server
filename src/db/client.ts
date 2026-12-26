import "dotenv/config"
import { MongoClient, type Db } from "mongodb";
import z from "zod";

/*
* Validate Database Configuration
*/
const envSchema = z.object({
    MONGODB_URI:z.string().min(1),
    MONGODB_DATABASE: z.string().min(1),
});

const env = envSchema.parse(process.env);

const {MONGODB_URI, MONGODB_DATABASE} = env;

/*
 * MongoDB Connection Configuration
 */
const clientOptions = {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    appName: "mcp-mongodb-server",
}

/*
 * Shared MongoDB Client and Connection Promise
 */

let clientPromise: Promise<MongoClient> | undefined;

/*
 * Establish or Reuse MongoDB Connection
 * @returns clientPromise
 */

export async function getMongoClient(): Promise<MongoClient> {
    if (!clientPromise) {
        const client = new MongoClient(MONGODB_URI, clientOptions);

        clientPromise = client.connect().catch((error: unknown)=>{
            clientPromise = undefined;
            void client.close().catch(()=>undefined);
            throw error;
        });
    }
    return clientPromise;
}
/*
 * Return the configured database instance
 * @returns db
 */
export async function getDatabase(): Promise<Db> {
    const client = await getMongoClient();

    return client.db(MONGODB_DATABASE);
}

/**
 * Gracefully Close the MongoDB Connection
 */

export async function closeMongoConnection(): Promise<void>{
    if (!clientPromise) return;

    const pendingConnection = clientPromise;
    clientPromise = undefined;

    try {
        const client = await pendingConnection;
        await client.close();
    } catch  {
        // A Failed Connection Has No Active Session to Close.
    }
}

