import "dotenv/config";

import type { Document } from "mongodb";
import { getDatabase, closeMongoConnection } from "../src/db/client.js";

/**
 * Seeds representative data into the database
 * Uses stable document IDs and upsert operations to prevent duplicate records when executed repeatedly
 */

async function seedDatabase(): Promise<void> {
    try {
        const db = await getDatabase();

        // Product sample data
        const products:Document[] =[
            {
                _id: "product-001",
                name: "Thinkpad X1 carbon",
                category: "computers",
                price: 1450,
                currency: "USD",
                description: "Lightweight business laptop",
                tags: ["laptop", "business", "lenovo"],
            },
            {
                _id: "product-002",
                name: "Logitech MX Master 35",
                category: "Accessories",
                price: 99,
                currency: "USD",
                description: "Wireless productivity mouse",
                tags: ["mouse", "wireless", "logitech"],
            },
            {
                _id: "product-003",
                name: "Dell Ultrasharp U2723QE",
                category: "monitors",
                price: 520,
                currency: "USD",
                description: "27-inch 4K productivity monitor",
                tags: ["monitor", "4K", "dell"],
            },
        ];
        
        // Knowledge sample data

        const knowledge: Document[] = [
            {
                _id: "knowledge-001",
                title: "MongoDB Indexing Fundamentals",
                category: "database",
                content: "Indexes improve query performance by reducing the number of documents MongoDB must scan.",
                tags: ["mongodb", "indexing","performance"],
            },
            {
                _id: "knowledge-002",
                title: "Model Context Protocol Overview",
                category: "ai-infrastructure",
                content: "MCP provides a standardized protocol through which AI applications interact with external tools and data sources.",
                tags: ["mcp", "ai","integration"],
            },
            {
                _id: "knowledge-003",
                title: "Database connection pooling",
                category: "backend-engineering",
                content: "Connection pooling allows applications to reuse database connections, reducing connection overhead.",
                tags: ["mongodb", "pooling","backend"],
            },
        ];
        // 3. Notes sample data
        const notes: Document[] = [
            {
                _id: "note-001",
                title: "Database architecture",
                content: "The MongoDB MCP server separates database connectivity, security guardrails, and tool definitions.",
                createdAt: new Date("2026-12-27T10:00:00.000Z"),
            },
            {
                _id: "note-002",
                title: "Query safety",
                content: "Database operations should be validated before reaching the MongoDB driver.",
                createdAt: new Date("2026-12-27T10:00:00.000Z"),
            },
        ];

        // 4. Idempotent seed Operation

        async function seedCollection(collectionName:string, documents: Document[]): Promise<void> {
            const collection = db.collection(collectionName);
            const operations = documents.map(document => ({
                updateOne: {
                    filter: {_id: document._id},
                    update: {
                        $setOnInsert: document,
                    },
                    upsert: true,
                }
            }));

            const result = await collection.bulkWrite(operations);

            console.log(
                `[seed] ${collectionName}:`,
                `${result.upsertedCount} inserted`,
                `${result.matchedCount} already existed.`,
            );
        }
        // 5. Execute seeding
        console.log("[seed] Initializing database seeding...");

        await seedCollection("products", products);
        await seedCollection("knowledge", knowledge);
        await seedCollection("notes", notes);

        console.log("[seed] Database seeding completed.");
    } catch (error: unknown) {
        console.error("[seed] Database seeding failed", error);
        process.exitCode = 1;
    } finally{
        await closeMongoConnection();
        console.log("[seed] MongoDB connection closed.");
    }
}

void seedDatabase();