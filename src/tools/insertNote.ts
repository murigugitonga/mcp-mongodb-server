import z from "zod";
import { getDatabase } from "../db/client.js";
import { assertWritableCollection } from "../db/guardrails.js";
import { Collection } from "mongodb";

/**
 * MongoDB MCP Server
 * 
 * Provides validated note insertion.
 * Write access is restricted to the the notes collection
 */

// Input Validation
export const insertNoteSchema = z.object({
    title: z.string().trim().min(5, "Title must contain atleast 5 characters.").max(120,"Title cannot exceed 120 characters."),
    content: z.string().trim().min(1,"Note content cannot be empty.").max(5000,"New content cannot exceed 5000 characters.")
}).strict();

export type insertNoteInput = z.infer<typeof insertNoteSchema>;

// Note insertion

export async function insertNote(input:insertNoteInput) {
    // Validate input before database access
    const validatedInput = insertNoteSchema.parse(input);


    // Enforce write permissions
    const collectionName = "notes";

    assertWritableCollection(collectionName);
    //Obtain database connection
    const db = await getDatabase();
    //construct server-controlled environment
    const note = {
        title: validatedInput.title,
        content: validatedInput.content,
        createdAt: new Date(),
    };

    // insert document
    const result = await db.collection(collectionName).insertOne(note);

    // return structured metadata
    return {
        success: result.acknowledged,
        collection: collectionName,
        insertedId: result.insertedId.toString(),
        title: note.title,
        createdAt: note.createdAt.toISOString()
    };
}






