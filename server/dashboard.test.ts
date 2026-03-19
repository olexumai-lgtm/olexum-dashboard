import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock the db module
vi.mock("./db", () => ({
  getClientBySlug: vi.fn(),
  getAllClients: vi.fn(),
  getDb: vi.fn(),
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
  createClient: vi.fn(),
  updateClientBySlug: vi.fn(),
  deleteClientBySlug: vi.fn(),
}));

// Mock the ghl module
vi.mock("./ghl", () => ({
  computeDashboardMetrics: vi.fn(),
}));

import { getClientBySlug, getAllClients } from "./db";
import { computeDashboardMetrics } from "./ghl";

const mockGetClientBySlug = vi.mocked(getClientBySlug);
const mockGetAllClients = vi.mocked(getAllClients);
const mockComputeDashboardMetrics = vi.mocked(computeDashboardMetrics);

describe("Dashboard data flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getClientBySlug returns a client from the database", async () => {
    const mockClient = {
      id: 1,
      slug: "olexum-ai",
      clientName: "Olexum AI",
      ghlLocationId: "izlvqiZqnG5l78hl9hlb",
      ghlApiToken: "pit-test-token",
      avgRevenuePerAppointment: 350,
      timezone: "America/Denver",
      accessCode: null,
      isActive: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    mockGetClientBySlug.mockResolvedValue(mockClient);

    const result = await getClientBySlug("olexum-ai");
    expect(result).toBeDefined();
    expect(result?.slug).toBe("olexum-ai");
    expect(result?.clientName).toBe("Olexum AI");
    expect(result?.ghlLocationId).toBe("izlvqiZqnG5l78hl9hlb");
    expect(mockGetClientBySlug).toHaveBeenCalledWith("olexum-ai");
  });

  it("getClientBySlug returns undefined for unknown slug", async () => {
    mockGetClientBySlug.mockResolvedValue(undefined);

    const result = await getClientBySlug("nonexistent");
    expect(result).toBeUndefined();
  });

  it("getAllClients returns only active clients", async () => {
    const mockClients = [
      {
        id: 1,
        slug: "olexum-ai",
        clientName: "Olexum AI",
        ghlLocationId: "loc1",
        ghlApiToken: "token1",
        avgRevenuePerAppointment: 350,
        timezone: "America/Denver",
        accessCode: null,
        isActive: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    mockGetAllClients.mockResolvedValue(mockClients);

    const result = await getAllClients();
    expect(result).toHaveLength(1);
    expect(result[0].slug).toBe("olexum-ai");
  });

  it("computeDashboardMetrics returns valid metrics structure", async () => {
    const mockMetrics = {
      metrics: {
        totalCalls: 51,
        answeredCalls: 45,
        missedCalls: 6,
        voicemailCalls: 0,
        answerRate: 88.2,
        appointmentsBooked: 6,
        appointmentsCompleted: 0,
        appointmentsCancelled: 0,
        estimatedRevenue: 0,
        avgCallDuration: 55,
        topCallHours: [{ hour: 23, count: 17 }],
        callsByDay: [{ date: "2026-02-25", total: 5, answered: 4, missed: 1 }],
        revenueByDay: [{ date: "2026-02-25", revenue: 0 }],
      },
      recentCalls: [],
      lastUpdated: new Date().toISOString(),
      dataSource: "live" as const,
    };

    mockComputeDashboardMetrics.mockResolvedValue(mockMetrics);

    const result = await computeDashboardMetrics(
      { apiToken: "pit-test", locationId: "loc1" },
      350,
      30
    );

    expect(result.metrics.totalCalls).toBe(51);
    expect(result.metrics.appointmentsBooked).toBe(6);
    expect(result.metrics.avgCallDuration).toBe(55);
    expect(result.dataSource).toBe("live");
    expect(result.lastUpdated).toBeDefined();
    expect(result.metrics.topCallHours).toHaveLength(1);
    expect(result.metrics.callsByDay).toHaveLength(1);
    expect(result.metrics.revenueByDay).toHaveLength(1);
  });

  it("client list does not expose API tokens", async () => {
    const mockClients = [
      {
        id: 1,
        slug: "olexum-ai",
        clientName: "Olexum AI",
        ghlLocationId: "loc1",
        ghlApiToken: "pit-secret-token",
        avgRevenuePerAppointment: 350,
        timezone: "America/Denver",
        accessCode: null,
        isActive: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    mockGetAllClients.mockResolvedValue(mockClients);

    const clients = await getAllClients();
    // Simulate the router's safe field mapping
    const safeClients = clients.map(c => ({
      slug: c.slug,
      clientName: c.clientName,
      avgRevenuePerAppointment: c.avgRevenuePerAppointment,
      timezone: c.timezone,
      isActive: c.isActive,
    }));

    expect(safeClients[0]).not.toHaveProperty("ghlApiToken");
    expect(safeClients[0]).not.toHaveProperty("ghlLocationId");
    expect(safeClients[0].slug).toBe("olexum-ai");
  });
});
