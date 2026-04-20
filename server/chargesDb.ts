import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { charges } from "./schema";

let _chargesDb: ReturnType<typeof drizzle> | null = null;

/**
 * Lazily create the Postgres drizzle instance for the charges database.
 * Connects via CHARGES_DATABASE_URL (the same DB our webhooks write to).
 */
export function getChargesDb() {
  if (!_chargesDb && process.env.CHARGES_DATABASE_URL) {
    try {
      const client = postgres(process.env.CHARGES_DATABASE_URL);
      _chargesDb = drizzle(client, { schema: { charges } });
    } catch (error) {
      console.warn("[ChargesDB] Failed to connect:", error);
      _chargesDb = null;
    }
  }
  return _chargesDb;
}
