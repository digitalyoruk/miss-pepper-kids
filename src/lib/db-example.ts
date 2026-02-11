/**
 * Example usage of Drizzle ORM
 * 
 * This file demonstrates how to use the database client.
 * You can import { db } from "@/lib/db" in your API routes or server components.
 */

import { db } from "@/lib/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

// Example: Get all users
export async function getAllUsers() {
  return await db.select().from(users);
}

// Example: Get user by ID
export async function getUserById(id: string) {
  return await db.select().from(users).where(eq(users.id, id)).limit(1);
}

// Example: Create a new user
export async function createUser(email: string, name?: string) {
  return await db.insert(users).values({ email, name }).returning();
}

// Example: Update a user
export async function updateUser(id: string, updates: { email?: string; name?: string }) {
  return await db
    .update(users)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning();
}

// Example: Delete a user
export async function deleteUser(id: string) {
  return await db.delete(users).where(eq(users.id, id)).returning();
}
