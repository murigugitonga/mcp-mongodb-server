import type { Document } from "mongodb";

/**
 * Database security policies for the MongoDB MCP Server
 * 
 * This module validates database access before operations reach the MongoDB driver
 */

// 1. Collection access policies

const READABLE_COLLECTIONS = new Set([
    "products", "knowledge"
]);

const WRITABLE_COLLECTIONS = new Set([
    "notes"
]);

export function assertReadableCollection(collectionName: string): void{
    if (!READABLE_COLLECTIONS.has(collectionName)) {
        throw new Error(`Read access denied for collection: ${collectionName}`);
    }
}

export function assertWritableCollection(collectionName: string):void{
    if (!WRITABLE_COLLECTIONS.has(collectionName)) {
        throw new Error(`Write access denied for collection: ${collectionName}`);
    }
}

// #2. Query limits

export const DEFAULT_QUERY_LIMIT = 10;
export const MAX_QUERY_LIMIT = 50;

export function assertQueryLimit( limit: number | undefined): number{
    const effectiveLimit = limit ?? DEFAULT_QUERY_LIMIT;

    if(
        !Number.isInteger(effectiveLimit) || effectiveLimit < 1 || effectiveLimit > MAX_QUERY_LIMIT 
    ){
        throw new Error(`Query limit must be an integer between 1 and ${MAX_QUERY_LIMIT}`);
    }
    return effectiveLimit;
}

// 3. MongoDB Operator policies

const ALLOWED_OPERATORS = new Set(["$eq","$ne","$gt","$gte","$lt","$lte","$in","$nin","$exists","$and","or"]);
const LOGICAL_OPERATORS = new Set(["$and","$or"]);

const UNSAFE_KEYS = new Set(["__proto__", "prototype", "constructor"]);

const MAX_FILTER_DEPTH = 8;
const MAX_LOGICAL_CONDITIONS = 10;
const MAX_IN_VALUES = 100;

/**
 * Ensures that filter values are JSON-like plain objects rather than arbitrary instances
 *
 */

function isPlainObject(value: unknown): value is Record<string,unknown> {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        
        return false;
    }
}