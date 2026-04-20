/**
 * GoHighLevel API Service
 *
 * Handles communication with the GHL API for call logs and SMS data.
 * Accepts per-client API tokens, location IDs, and optional agentId for filtering.
 *
 * API Base: https://services.leadconnectorhq.com
 * Auth: Bearer token (Private Integration Token)
 * Version Header: 2021-04-15
 *
 * Voice AI Call Logs: /voice-ai/dashboard/call-logs
 */

const GHL_BASE_URL = "https://services.leadconnectorhq.com";
const GHL_API_VERSION = "2021-04-15";

/**
 * Client credentials for GHL API calls.
 * Each client has their own token, location ID, and optional agentId.
 */
export interface GHLClientCredentials {
  apiToken: string;
  locationId: string;
  agentId?: string | null;
}

async function ghlFetch(
  creds: GHLClientCredentials,
  path: string,
  params?: Record<string, string>,
  options?: { allowNotFound?: boolean; method?: string; body?: any }
): Promise<any> {
  const url = new URL(`${GHL_BASE_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value) url.searchParams.set(key, value);
    });
  }

  const fetchOptions: RequestInit = {
    method: options?.method || "GET",
    headers: {
      Authorization: `Bearer ${creds.apiToken}`,
      Version: GHL_API_VERSION,
      Accept: "application/json",
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
    },
  };

  if (options?.body) {
    fetchOptions.body = JSON.stringify(options.body);
  }

  const response = await fetch(url.toString(), fetchOptions);

  if (!response.ok) {
    const errorBody = await response.text();
    if (options?.allowNotFound && response.status === 404) {
      console.warn(`[GHL API] ${response.status} ${path}: endpoint not available`);
      return null;
    }
    console.error(`[GHL API] ${response.status} ${path}:`, errorBody);
    throw new Error(`GHL API error: ${response.status} - ${errorBody}`);
  }

  return response.json();
}

// ─── Call Logs (Voice AI Dashboard) ─────────────────────────────────

export interface GHLCallAction {
  actionId: string;
  actionType: string;
  actionName: string;
  actionParameters?: Record<string, any>;
  executedAt?: string;
  triggerReceivedAt?: string;
}

export interface GHLCallLog {
  id: string;
  contactId?: string;
  fromNumber?: string;
  createdAt: string;
  duration: number;
  agentId?: string;
  isAgentDeleted?: boolean;
  summary?: string;
  transcript?: string;
  translation?: string | null;
  extractedData?: Record<string, any>;
  trialCall?: boolean;
  messageId?: string;
  executedCallActions?: GHLCallAction[];
}

export interface GHLCallLogsResponse {
  callLogs: GHLCallLog[];
  total: number;
  page: number;
  pageSize: number;
}

export async function getCallLogs(
  creds: GHLClientCredentials,
  options?: { page?: number; startDate?: string; endDate?: string }
): Promise<GHLCallLogsResponse> {
  const params: Record<string, string> = {
    locationId: creds.locationId,
    page: String(options?.page ?? 1),
  };

  // Filter by specific agent if provided
  if (creds.agentId) {
    params.agentId = creds.agentId;
  }

  if (options?.startDate) params.startDate = options.startDate;
  if (options?.endDate) params.endDate = options.endDate;

  const result = await ghlFetch(creds, "/voice-ai/dashboard/call-logs", params, { allowNotFound: true });
  if (!result) {
    return { callLogs: [], total: 0, page: 1, pageSize: 10 };
  }
  return result;
}

export async function getAllCallLogs(
  creds: GHLClientCredentials,
  options?: { startDate?: string; endDate?: string }
): Promise<GHLCallLog[]> {
  const allLogs: GHLCallLog[] = [];
  let page = 1;

  // IMPORTANT: The GHL /voice-ai/dashboard/call-logs endpoint ignores
  // startDate/endDate query params entirely. It always returns ALL call logs
  // sorted newest-first. We must filter client-side and stop paginating
  // once we've passed the target date range to avoid unnecessary API calls.
  const startCutoff = options?.startDate ? new Date(options.startDate).getTime() : null;
  const endCutoff = options?.endDate ? new Date(options.endDate).getTime() : null;
  let reachedOlderThanRange = false;

  while (true) {
    const response = await getCallLogs(creds, {
      page,
      startDate: options?.startDate,
      endDate: options?.endDate,
    });

    const logs = response.callLogs || [];
    if (logs.length === 0) break;

    for (const log of logs) {
      const logTime = new Date(log.createdAt).getTime();

      // Logs are newest-first: if this log is older than our start date,
      // mark that we've passed the range (stop after this page)
      if (startCutoff && logTime < startCutoff) {
        reachedOlderThanRange = true;
        continue;
      }

      // Skip logs newer than end date (shouldn't happen often)
      if (endCutoff && logTime > endCutoff) {
        continue;
      }

      allLogs.push(log);
    }

    const totalPages = Math.ceil((response.total || 0) / (response.pageSize || 10));
    if (reachedOlderThanRange || page >= totalPages || page >= 100) break;
    page++;
  }

  const agentLabel = creds.agentId ? ` (agent: ${creds.agentId.slice(0, 8)}...)` : "";
  console.log(`[GHL] Fetched ${allLogs.length} call logs (date-filtered) across ${page} pages${agentLabel}`);
  return allLogs;
}

// ─── SMS & Action Breakdown ─────────────────────────────────────────

export interface SMSActionBreakdown {
  bookingLink: number;
  callback: number;
  textOnlyLine: number;
  voicemail: number;
  rescheduleLink: number;
  other: number;
}

/**
 * Extract SMS and action counts from call logs.
 * SMS actions: actionType === "SMS"
 * Callback: actionType === "WORKFLOW_TRIGGER" && actionName === "Callback"
 * Voicemail: actionType === "CUSTOM_ACTION" && actionName === "Voicemail"
 */
function computeSMSBreakdown(callLogs: GHLCallLog[]): { totalSMS: number; breakdown: SMSActionBreakdown } {
  const breakdown: SMSActionBreakdown = {
    bookingLink: 0,
    callback: 0,
    textOnlyLine: 0,
    voicemail: 0,
    rescheduleLink: 0,
    other: 0,
  };

  let totalSMS = 0;

  for (const call of callLogs) {
    const actions = call.executedCallActions || [];
    for (const action of actions) {
      const type = action.actionType;
      const name = (action.actionName || "").toLowerCase();

      if (type === "SMS") {
        totalSMS++;
        if (name.includes("booking") || name.includes("appointment booked")) {
          breakdown.bookingLink++;
        } else if (name.includes("text only")) {
          breakdown.textOnlyLine++;
        } else if (name.includes("reschedule")) {
          breakdown.rescheduleLink++;
        } else {
          breakdown.other++;
        }
      } else if (type === "WORKFLOW_TRIGGER" && name.includes("callback")) {
        breakdown.callback++;
      } else if (type === "CUSTOM_ACTION" && name.includes("voicemail")) {
        breakdown.voicemail++;
      }
    }
  }

  return { totalSMS, breakdown };
}

// ─── Call Metrics Computation ────────────────────────────────────────

export interface CallMetrics {
  totalCalls: number;
  answeredCalls: number;
  missedCalls: number;
  avgCallDuration: number;
  smsSent: number;
  smsBreakdown: SMSActionBreakdown;
  topCallHours: { hour: number; count: number }[];
  callsByDay: { date: string; total: number; answered: number; missed: number }[];
}

export interface CallMetricsResponse {
  callMetrics: CallMetrics;
  lastUpdated: string;
}

/**
 * Compute call-related dashboard metrics from GHL data.
 * Appointment/billing metrics now come from the Postgres charges table.
 */
export async function computeCallMetrics(
  creds: GHLClientCredentials,
  days: number = 30
): Promise<CallMetricsResponse> {
  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - days);

  const startDateStr = startDate.toISOString();
  const endDateStr = now.toISOString();

  const callLogs = await getAllCallLogs(creds, { startDate: startDateStr, endDate: endDateStr });

  // ─── Call Metrics ───
  const totalCalls = callLogs.length;
  const answeredCalls = callLogs.filter(c => c.duration > 5).length;
  const missedCalls = callLogs.filter(c => c.duration <= 5).length;

  const durations = callLogs
    .filter(c => c.duration > 5)
    .map(c => c.duration);
  const avgCallDuration = durations.length > 0
    ? durations.reduce((a, b) => a + b, 0) / durations.length
    : 0;

  // ─── SMS & Action Breakdown ───
  const { totalSMS, breakdown: smsBreakdown } = computeSMSBreakdown(callLogs);

  // ─── Time-Series: Calls by Day ───
  const callsByDayMap: Record<string, { total: number; answered: number; missed: number }> = {};
  for (let d = days - 1; d >= 0; d--) {
    const date = new Date(now);
    date.setDate(date.getDate() - d);
    const dateStr = date.toISOString().split("T")[0];
    callsByDayMap[dateStr] = { total: 0, answered: 0, missed: 0 };
  }

  callLogs.forEach(call => {
    const dateStr = (call.createdAt || "").split("T")[0];
    if (callsByDayMap[dateStr]) {
      callsByDayMap[dateStr].total++;
      if (call.duration > 5) {
        callsByDayMap[dateStr].answered++;
      } else {
        callsByDayMap[dateStr].missed++;
      }
    }
  });

  const callsByDay = Object.entries(callsByDayMap).map(([date, counts]) => ({
    date,
    ...counts,
  }));

  // ─── Peak Call Hours ───
  const hourCounts: Record<number, number> = {};
  callLogs.forEach(call => {
    if (call.createdAt) {
      const hour = new Date(call.createdAt).getHours();
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    }
  });

  const topCallHours = Object.entries(hourCounts)
    .map(([hour, count]) => ({ hour: parseInt(hour), count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  console.log(`[Dashboard] Computed call metrics: ${totalCalls} calls, ${totalSMS} SMS sent`);

  return {
    callMetrics: {
      totalCalls,
      answeredCalls,
      missedCalls,
      avgCallDuration,
      smsSent: totalSMS,
      smsBreakdown,
      topCallHours,
      callsByDay,
    },
    lastUpdated: new Date().toISOString(),
  };
}
