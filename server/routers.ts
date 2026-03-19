import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { computeDashboardMetrics } from "./ghl";
import { getClientBySlug, getAllClients, createClient, updateClientBySlug, deleteClientBySlug } from "./db";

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
     * Fetch live dashboard metrics from GHL for a specific client.
     * Looks up the client by slug in the database, then uses their
     * per-client API token and location ID to fetch data.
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

        try {
          const result = await computeDashboardMetrics(
            {
              apiToken: client.ghlApiToken,
              locationId: client.ghlLocationId,
              agentId: client.agentId,
            },
            client.avgRevenuePerAppointment,
            input.days
          );
          return result;
        } catch (error) {
          console.error(`[Dashboard] Failed to fetch GHL metrics for ${input.slug}:`, error);
          throw new Error("Failed to fetch dashboard data from GoHighLevel");
        }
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
          useExternalCRM: !!client.agentId,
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
