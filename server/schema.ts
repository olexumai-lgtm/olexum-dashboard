import { pgTable, uuid, text, integer, timestamp } from "drizzle-orm/pg-core";

/**
 * Read-only schema for the shared charges table.
 * This table lives in the centralized Postgres database and is written to
 * by our webhook service. The dashboard reads from it to guarantee metrics
 * match the client's bi-weekly invoice exactly.
 */
export const charges = pgTable("charges", {
  id: uuid("id").primaryKey(),
  contactId: text("contact_id"),
  externalAppointmentId: text("external_appointment_id"),
  locationId: text("location_id"),
  appointmentTimestamp: text("appointment_timestamp"),
  amountCents: integer("amount_cents"),
  status: text("status"),
  createdAt: timestamp("created_at"),
});
