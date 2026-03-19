import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Client configurations for dashboard routing.
 * Each row represents one client with their own GHL sub-account.
 * 
 * URL pattern: /{slug}
 * The slug is the unique URL path for the client's dashboard.
 */
export const clients = mysqlTable("clients", {
  id: int("id").autoincrement().primaryKey(),
  /** URL slug — unique, lowercase, used in the URL path */
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  /** Display name shown on the dashboard header */
  clientName: varchar("clientName", { length: 255 }).notNull(),
  /** GHL Location ID for this client's sub-account */
  ghlLocationId: varchar("ghlLocationId", { length: 128 }).notNull(),
  /** GHL Private Integration Token for this client's sub-account */
  ghlApiToken: varchar("ghlApiToken", { length: 255 }).notNull(),
  /** Average revenue per completed appointment (used for revenue estimation) */
  avgRevenuePerAppointment: int("avgRevenuePerAppointment").notNull().default(350),
  /** Client timezone (IANA format) */
  timezone: varchar("timezone", { length: 64 }).notNull().default("America/Denver"),
  /** Optional GHL Voice AI Agent ID to filter call logs by specific agent */
  agentId: varchar("agentId", { length: 128 }),
  /** Optional access code for PIN-based dashboard protection */
  accessCode: varchar("accessCode", { length: 128 }),
  /** Whether this client dashboard is active */
  isActive: int("isActive").notNull().default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Client = typeof clients.$inferSelect;
export type InsertClient = typeof clients.$inferInsert;
