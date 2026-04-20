import { COOKIE_NAME } from "@shared/const";
import { eq, and, count } from "drizzle-orm";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { computeCallMetrics } from "./ghl";
import { getClientBySlug, getAllClients, createClient, updateClientBySlug, deleteClientBySlug } from "./db";
import { getChargesDb } from "./chargesDb";
import { charges } from "./schema";

const RATE_PER_BOOKING = 20; // $20 flat rate per booking

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  dashboard: router({
    /**
     * Check if a client dashboard requires a PIN.
     */
    checkAccess: publicProcedure
      .input(z.object({ slug: z.string().min(1) }))
      .query(async ({ input }) => {
        const client = await getClientBySlug(input.slug);
        if (!client) return { exists: false, requiresPin: false };
        return {
          exists: true,
          requiresPin: !!client.accessCode,
          clientName: client.clientName,
        };
      }),

    /**
     * Validate a PIN for a client dashboard.
     */
    verifyPin: publicProcedure
      .input(z.object({ slug: z.string().min(1), pin: z.string().min(1) }))
      .mutation(async ({ input }) => {
        const client = await getClientBySlug(input.slug);
        if (!client) throw new Error("Client not found");
        if (!client.accessCode) return { valid: true };
        return { valid: client.accessCode === input.pin };
      }),

    /**
     * Fetch dashboard metrics.
     * - Call/SMS metrics come from the GHL API (live).
     * - Appointment/billing metrics come from the Postgres charges table.
     */
    getMetrics: publicProcedure
      .input(
        z.object({
          slug: z.string().min(1),
          days: z.number().min(1).max(90).default(30),
        })
      )
      .query(async ({ input }) => {
        const client = await getClientBySlug(input.slug);
        if (!client) {
          throw new Error(`Client not found: ${input.slug}`);
        }

        // Fetch call metrics from GHL and charges metrics from Postgres in parallel
        const [callData, chargesData] = await Promise.all([
          computeCallMetrics(
            {
              apiToken: client.ghlApiToken,
              locationId: client.ghlLocationId,
              agentId: client.agentId,
            },
            input.days
          ),
          getChargesMetrics(client.ghlLocationId),
        ]);

        return {
          metrics: {
            ...callData.callMetrics,
            ...chargesData,
          },
          lastUpdated: callData.lastUpdated,
        };
      }),
  }),

  clients: router({
    /**
     * List all active clients (public — used by the index page).
     * Returns only safe fields (no API tokens).
     */
    list: publicProcedure.query(async () => {
      const allClients = await getAllClients();
      return allClients.map(c => ({
        slug: c.slug,
        clientName: c.clientName,
        avgRevenuePerAppointment: c.avgRevenuePerAppointment,
        timezone: c.timezone,
        isActive: c.isActive,
      }));
    }),

    /**
     * Get a single client by slug (public — used by the dashboard page).
     * Returns safe fields only.
     */
    getBySlug: publicProcedure
      .input(z.object({ slug: z.string().min(1) }))
      .query(async ({ input }) => {
        const client = await getClientBySlug(input.slug);
        if (!client) return null;
        return {
          slug: client.slug,
          clientName: client.clientName,
          avgRevenuePerAppointment: client.avgRevenuePerAppointment,
          timezone: client.timezone,
          isActive: client.isActive,
        };
      }),

    /**
     * Create a new client (admin only).
     */
    create: protectedProcedure
      .input(
        z.object({
          slug: z.string().min(1).max(128),
          clientName: z.string().min(1).max(255),
          ghlLocationId: z.string().min(1).max(128),
          ghlApiToken: z.string().min(1).max(255),
          avgRevenuePerAppointment: z.number().min(0).default(350),
          timezone: z.string().default("America/Denver"),
        })
      )
      .mutation(async ({ input }) => {
        await createClient(input);
        return { success: true };
      }),

    /**
     * Update an existing client (admin only).
     */
    update: protectedProcedure
      .input(
        z.object({
          slug: z.string().min(1),
          updates: z.object({
            clientName: z.string().min(1).max(255).optional(),
            ghlLocationId: z.string().min(1).max(128).optional(),
            ghlApiToken: z.string().min(1).max(255).optional(),
            avgRevenuePerAppointment: z.number().min(0).optional(),
            timezone: z.string().optional(),
            isActive: z.number().min(0).max(1).optional(),
          }),
        })
      )
      .mutation(async ({ input }) => {
        await updateClientBySlug(input.slug, input.updates);
        return { success: true };
      }),

    /**
     * Delete a client (admin only).
     */
    delete: protectedProcedure
      .input(z.object({ slug: z.string().min(1) }))
      .mutation(async ({ input }) => {
        await deleteClientBySlug(input.slug);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;

// ─── Charges Helpers ────────────────────────────────────────────────

interface ChargesMetrics {
  totalAppointmentsBooked: number;
  currentUnbilledAppointments: number;
  totalCurrentBill: number;
}

/**
 * Query the Postgres charges table for a given location's billing metrics.
 */
async function getChargesMetrics(locationId: string): Promise<ChargesMetrics> {
  const db = getChargesDb();
  if (!db) {
    console.warn("[Charges] Database not available — returning zeroes");
    return { totalAppointmentsBooked: 0, currentUnbilledAppointments: 0, totalCurrentBill: 0 };
  }

  const [totalResult, unbilledResult] = await Promise.all([
    db
      .select({ value: count() })
      .from(charges)
      .where(eq(charges.locationId, locationId)),
    db
      .select({ value: count() })
      .from(charges)
      .where(
        and(
          eq(charges.locationId, locationId),
          eq(charges.status, "tallied")
        )
      ),
  ]);

  const totalAppointmentsBooked = totalResult[0]?.value ?? 0;
  const currentUnbilledAppointments = unbilledResult[0]?.value ?? 0;
  const totalCurrentBill = currentUnbilledAppointments * RATE_PER_BOOKING;

  console.log(
    `[Charges] Location ${locationId}: ${totalAppointmentsBooked} total, ${currentUnbilledAppointments} unbilled, $${totalCurrentBill} bill`
  );

  return { totalAppointmentsBooked, currentUnbilledAppointments, totalCurrentBill };
}
