import { describe, expect, it, vi, beforeEach } from "vitest";

/**
 * Tests for client-side date filtering in getAllCallLogs.
 *
 * The GHL /voice-ai/dashboard/call-logs endpoint ignores startDate/endDate
 * query params, so getAllCallLogs must filter results client-side and stop
 * paginating once it encounters logs older than the requested range.
 *
 * We mock global fetch to simulate GHL API responses without hitting the real API.
 */

function makeLog(dateStr: string, id?: string) {
  return {
    id: id || `log-${dateStr}`,
    createdAt: new Date(dateStr).toISOString(),
    duration: 60,
    executedCallActions: [],
  };
}

// We need to dynamically import the module after setting up fetch mocks
// to ensure the real fetch is intercepted.
let getAllCallLogs: typeof import("./ghl").getAllCallLogs;

beforeEach(async () => {
  vi.restoreAllMocks();
  // Re-import fresh module for each test
  const mod = await import("./ghl");
  getAllCallLogs = mod.getAllCallLogs;
});

describe("getAllCallLogs date filtering", () => {
  it("filters out logs outside the requested date range", async () => {
    let callCount = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      callCount++;
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : (input as Request).url;
      const urlObj = new URL(url);
      const page = parseInt(urlObj.searchParams.get("page") || "1");

      let responseBody: any;
      if (page === 1) {
        responseBody = {
          callLogs: [
            makeLog("2026-02-26T10:00:00Z", "feb-26"),
            makeLog("2026-02-20T10:00:00Z", "feb-20"),
            makeLog("2026-02-10T10:00:00Z", "feb-10"),
          ],
          total: 6,
          page: 1,
          pageSize: 3,
        };
      } else {
        responseBody = {
          callLogs: [
            makeLog("2026-02-01T10:00:00Z", "feb-01"),
            makeLog("2026-01-25T10:00:00Z", "jan-25"),
            makeLog("2026-01-15T10:00:00Z", "jan-15"),
          ],
          total: 6,
          page: 2,
          pageSize: 3,
        };
      }

      return new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const creds = { apiToken: "pit-test", locationId: "loc1" };
    const result = await getAllCallLogs(creds, {
      startDate: "2026-02-01T00:00:00Z",
      endDate: "2026-02-28T23:59:59Z",
    });

    // Should only include February logs (4 of 6)
    expect(result).toHaveLength(4);
    expect(result.map((l) => l.id)).toEqual([
      "feb-26",
      "feb-20",
      "feb-10",
      "feb-01",
    ]);
  });

  it("stops paginating when it finds logs older than start date", async () => {
    let fetchCallCount = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      fetchCallCount++;
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : (input as Request).url;
      const urlObj = new URL(url);
      const page = parseInt(urlObj.searchParams.get("page") || "1");

      let responseBody: any;
      if (page === 1) {
        responseBody = {
          callLogs: [makeLog("2026-02-15T10:00:00Z", "feb-15")],
          total: 3,
          page: 1,
          pageSize: 1,
        };
      } else if (page === 2) {
        responseBody = {
          callLogs: [makeLog("2026-01-20T10:00:00Z", "jan-20")],
          total: 3,
          page: 2,
          pageSize: 1,
        };
      } else {
        // Page 3 should never be reached
        responseBody = {
          callLogs: [makeLog("2025-12-01T10:00:00Z", "dec-01")],
          total: 3,
          page: 3,
          pageSize: 1,
        };
      }

      return new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const creds = { apiToken: "pit-test", locationId: "loc1" };
    const result = await getAllCallLogs(creds, {
      startDate: "2026-02-01T00:00:00Z",
      endDate: "2026-02-28T23:59:59Z",
    });

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("feb-15");
    // Should have stopped after page 2 (found old log), not fetched page 3
    expect(fetchCallCount).toBe(2);
  });

  it("returns all logs when no date range is specified", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
      return new Response(
        JSON.stringify({
          callLogs: [
            makeLog("2026-02-26T10:00:00Z", "recent"),
            makeLog("2025-06-01T10:00:00Z", "old"),
          ],
          total: 2,
          page: 1,
          pageSize: 10,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });

    const creds = { apiToken: "pit-test", locationId: "loc1" };
    const result = await getAllCallLogs(creds);

    // Without date filtering, all logs should be returned
    expect(result).toHaveLength(2);
  });
});
