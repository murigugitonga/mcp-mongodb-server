import type {Document} from "mongodb";
import { getDatabase } from "../db/client.js";
import { assertReadableCollection, assertSafeFilter, assertQueryLimit } from "../db/guardrails.js";

/**
 * MongoDB MCP Server
 * Provides bounded, readOnly document retrieval.
 * All collection names, filters and query limits are validated before database execution.
 */

const QUERY_TIMEOUT_MS = 5000;

interface QueryDocsResult {
    collection: string,
    count: number,
    documents: Document[],
}

/**
 * Queries documents from an approved MongoDB collection
 */

export async function queryDocument(collectionName:string, filter: unknown = {}, limit?:number ): Promise<QueryDocsResult> {
    // Validate collection permissions
    assertReadableCollection(collectionName);
    //Validate MongoDB filter
    assertSafeFilter(filter);
    //Validate the result limit
    const safeLimit = assertQueryLimit(limit);
    // Execute bounded read-only memory
    const db = await getDatabase();

    const documents = await db.collection(collectionName).find(filter).limit(safeLimit).maxTimeMS(QUERY_TIMEOUT_MS).toArray();

    // Return structured results
    return { 
        collection: collectionName,
        count: documents.length,
        documents,
    };
}
