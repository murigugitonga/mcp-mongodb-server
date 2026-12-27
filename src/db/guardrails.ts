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

    if(!Number.isInteger(effectiveLimit) || effectiveLimit < 1 || effectiveLimit > MAX_QUERY_LIMIT ){
        throw new Error(`Query limit must be an integer between 1 and ${MAX_QUERY_LIMIT}`);
    }
    return effectiveLimit;
}

// 3. MongoDB Operator policies

const ALLOWED_OPERATORS = new Set(["$eq","$ne","$gt","$gte","$lt","$lte","$in","$nin","$exists","$and","$or"]);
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
    const prototype = Object.getPrototypeOf(value);

    return (
        prototype === Object.prototype || prototype === null
    );
}

/**
 * Recursively validates a MongoDB filter
 */

function validateFilterNode(node: Record<string, unknown>, depth = 0): void{
    if (depth > MAX_FILTER_DEPTH) {
        throw new Error("Query parameter exceeds maximum nesting depth.");
    } 
    for (const [key,value] of Object.entries(node)) {
        // Block prototype pollution keys
        if (UNSAFE_KEYS.has(key)) {
            throw new Error(`Unsafe filter key: ${key}`);
        }

        //Validate MongoDB Operators
        if (key.startsWith("$")) {
            if (!ALLOWED_OPERATORS.has(key)) {
                throw new Error(`MongoDB Operator not permitted: ${key}`);
            }
        // Logical Operators must contain arrays of filters
            if (LOGICAL_OPERATORS.has(key)) {
                if(!Array.isArray(value) || value.length < 1 || value.length > MAX_LOGICAL_CONDITIONS){
                    throw new Error(`${key} must contain between 1 and ${MAX_LOGICAL_CONDITIONS} conditions`);
                }

                for (const condition of value) {
                    if (!isPlainObject(condition)) {
                        throw new Error(`${key} conditions must be plain objects`);
                    }

                    validateFilterNode(condition, depth + 1);
                }
                continue;
            }

            // Membership operators require bounded arrays.
            if (key === "$in" || key === "$nin") {
                if (!Array.isArray(value) || value.length > MAX_IN_VALUES) {
                    throw new Error(`${key} must contain at most ${MAX_IN_VALUES} values.`);
                }
                continue;
            }
            // Existence check require a boolean
            if (key === "$exists" && typeof value !== "boolean") {
                throw new Error("$exists must be a boolean.");
            }

            // Comparison Operators accept scalar values only
            if (key === "$exists" && (typeof value === "object" && value !==null)) {
                throw new Error(`Invalid value supplied for operator ${key}`);
            }
            continue;
        }

        // Validate nested field conditions.
        if(isPlainObject(value)){
            validateFilterNode(value, depth + 1);
        }else if(Array.isArray(value)){
            if (value.length > MAX_IN_VALUES) {
               throw new Error(`Filter array for ${key} exceeds the permitted size.`); 
            }

            for (const item of value) {
                if (item !== null && typeof item === "object") {
                    throw new Error(`Nested objects are not permitted in filter arrays for ${key}.`);
                }
            }
        }
    }
}

// 4. Public filter validation interface

export function assertSafeFilter(filter: unknown): asserts filter is Document{
    if (!isPlainObject(filter)) {
        throw new Error("MongoDB filter must be a plain object.");
    }
    validateFilterNode(filter);
}