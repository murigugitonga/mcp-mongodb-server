import { Collection, type Document } from "mongodb";
import { getDatabase } from "../db/client.js";
import { assertReadableCollection } from "../db/guardrails.js";

const Default_SAMPLE_SIZE = 10;
const MAX_SAMPLE_SIZE = 20;
const MAX_NESTING_DEPTH = 5;

/**
 * infers a field type without exposing its value
 */

function inferFieldType(value: unknown, depth = 0): string{
    if (value === null) return "null";
    if (value instanceof Date) return "date";

    if (Array.isArray(value)) {
        if(value.length === 0) return "array<unknown>";

        const itemTypes = new Set(
            value.map(item => inferFieldType(item, depth+1))
        );
        return `array<${[...itemTypes].sort().join("|")}>`;
    }

    if (typeof value === "object"){
        if(depth >= MAX_NESTING_DEPTH){
            return "object";
        }
        // Recognize MongoDB BSON types
        const constructorName = value.constructor?.name;

        if(constructorName && constructorName !== "Object") return constructorName;

        return "object"
    }

    return typeof value;
}

/**
 * Inspect the structure of an approved collection
 */

export async function inspectCollectionSchema(collectionName: string, sampleSize = Default_SAMPLE_SIZE,) : Promise<Document>{
    // Enforce collection access policy
    assertReadableCollection(collectionName);

    // Validate sample size
    if (!Number.isInteger(sampleSize) || sampleSize < 1 || sampleSize > MAX_SAMPLE_SIZE) {
        throw new Error(`Sample size must be an integer between 1 and ${MAX_SAMPLE_SIZE}.`);
    }

    // Retrieve a bounded random sample
    const db = await getDatabase()

    const documents = await db.collection(collectionName).aggregate<Document>(
        [{
            $sample:{
                size: sampleSize,
            },
        }],
        {
            maxTimeMS: 5000,
        }
    ).toArray();

    // Handle empty collections
    if (documents.length ===0) {
        return{
            collection: collectionName,
            sampledDocuments: 0,
            fields: {},
            message: "The collection contains no documents."
        };
    }

    // Infer field typess across sampled documents.
    const fields:Record<string, Set<string>> = {};

    for (const document of documents) {
        for (const [field,value] of Object.entries(document)) {
            if (!fields[field]) {
                fields[field] = new Set<string>();
            }
            fields[field].add(inferFieldType(value));
        }
    }

    // Convert sets into serializable arrays.
    const inferredFields: Record<string,string[]> = {};

    for (const [field, types] of Object.entries(fields)) {
        inferredFields[field] = [...types].sort();
    }

    // Return structural metadata only.
    return{
        collection: collectionName,
        sampledDocuments: documents.length,
        fields: inferredFields,
    }
}