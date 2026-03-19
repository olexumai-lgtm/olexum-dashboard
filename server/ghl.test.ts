import { describe, expect, it } from "vitest";

describe("GHL API Token Validation", () => {
  it("should authenticate with the GHL API using the provided token", async () => {
    const token = process.env.GHL_API_TOKEN;
    const locationId = process.env.GHL_LOCATION_ID;

    expect(token).toBeDefined();
    expect(token).toMatch(/^pit-/);
    expect(locationId).toBeDefined();
    expect(locationId!.length).toBeGreaterThan(5);

    // Make a lightweight API call to verify the token works
    const response = await fetch(
      `https://services.leadconnectorhq.com/calendars/?locationId=${locationId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Version: "2021-04-15",
          Accept: "application/json",
        },
      }
    );

    // A 200 or 201 means the token is valid and has access
    // A 401 means invalid token, 422 means bad params but token is valid
    console.log("GHL API Response Status:", response.status);
    const body = await response.json();
    console.log("GHL API Response:", JSON.stringify(body).slice(0, 500));

    // Token should not return 401 Unauthorized
    expect(response.status).not.toBe(401);
    // We accept 200 (success) or 422 (valid token, parameter issue)
    expect([200, 201, 422]).toContain(response.status);
  }, 15000); // 15s timeout for network call
});
