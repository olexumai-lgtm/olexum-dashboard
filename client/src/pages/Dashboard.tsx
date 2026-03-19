/**
 * Olexum Client Dashboard
 * 
 * Design: Solid dark surfaces, minimal borders, clean typography
 * Matches olexum.solutions aesthetic — pure black bg, subtle borders, green accents
 * Font: Outfit (300-800)
 * 
 * Route: /:slug — resolves client from URL slug via database
 * Data: Fetches live metrics from GHL via tRPC backend
 * Access: PIN-based protection per client
 * 
 * Two client types:
 * - Non-integrated (useExternalCRM=true): booking links, estimated revenue from 30% conversion
 * - Integrated (useExternalCRM=false): direct calendar bookings, actual appointment data
 */

import { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { Phone, MessageSquare, Clock, TrendingUp, DollarSign, CalendarCheck, Link2, Loader2, AlertTriangle, RefreshCw } from "lucide-react";
import { useParams, useLocation } from "wouter";
import DashboardHeader from "@/components/DashboardHeader";
import CallsChart from "@/components/CallsChart";
import RevenueChart from "@/components/RevenueChart";
import TopCallHours from "@/components/TopCallHours";
import SMSBreakdown from "@/components/SMSBreakdown";
import PinGate from "@/components/PinGate";
import { formatNumber, formatDuration, formatCurrency } from "@/lib/formatters";
import { trpc } from "@/lib/trpc";

const LOGO_URL = "https://files.manuscdn.com/user_upload_by_module/session_file/310519663309562810/gSByMzFOzKdTnjZW.png";

export default function Dashboard() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug || "";

  return <DashboardGate slug={slug} />;
}

/**
 * Gate component: checks if PIN is required, shows PinGate or Dashboard content.
 */
function DashboardGate({ slug }: { slug: string }) {
  const [unlocked, setUnlocked] = useState(false);

  const queryInput = useMemo(() => ({ slug }), [slug]);
  const { data: accessInfo, isLoading } = trpc.dashboard.checkAccess.useQuery(
    queryInput,
    { refetchOnWindowFocus: false }
  );

  // Check sessionStorage for existing PIN
  useEffect(() => {
    if (accessInfo && accessInfo.requiresPin) {
      const storedPin = sessionStorage.getItem(`pin_${slug}`);
      if (storedPin) {
        setUnlocked(true);
      }
    }
  }, [accessInfo, slug]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <img src={LOGO_URL} alt="Olexum" className="h-8 w-auto mx-auto mb-6 opacity-50" />
          <Loader2 size={24} className="animate-spin text-[#00ff88]/50 mx-auto mb-3" />
          <p className="text-sm text-white/25">Verifying access...</p>
        </motion.div>
      </div>
    );
  }

  if (accessInfo && accessInfo.requiresPin && !unlocked) {
    return (
      <PinGate
        slug={slug}
        clientName=""
        onUnlocked={() => {
          sessionStorage.setItem(`pin_${slug}`, "true");
          setUnlocked(true);
        }}
      />
    );
  }

  return <DashboardContent clientSlug={slug} />;
}

function ClientNotFound({ slug }: { slug: string }) {
  const [, setLocation] = useLocation();
  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center max-w-md mx-auto px-6"
      >
        <img src={LOGO_URL} alt="Olexum" className="h-8 w-auto mx-auto mb-8 opacity-50" />
        <h1 className="text-2xl font-semibold text-white/80 mb-3">Dashboard Not Found</h1>
        <p className="text-sm text-white/30 mb-6 leading-relaxed">
          No client dashboard exists for <span className="text-white/50 font-medium">"{slug}"</span>. 
          Please check the URL or contact your Olexum representative.
        </p>
        <button
          onClick={() => setLocation("/")}
          className="text-sm text-[#00ff88]/70 hover:text-[#00ff88] transition-colors"
        >
          View all dashboards
        </button>
      </motion.div>
    </div>
  );
}

function DashboardContent({ clientSlug }: { clientSlug: string }) {
  const days = 30;

  // Fetch client info from DB
  const { data: clientData, isLoading: clientLoading } = trpc.clients.getBySlug.useQuery(
    useMemo(() => ({ slug: clientSlug }), [clientSlug]),
    { refetchOnWindowFocus: false }
  );

  // Fetch live metrics from GHL via tRPC
  const queryInput = useMemo(() => ({
    slug: clientSlug,
    days,
  }), [clientSlug, days]);

  const { data: liveData, isLoading: metricsLoading, isError, refetch, isFetching } = trpc.dashboard.getMetrics.useQuery(
    queryInput,
    {
      refetchOnWindowFocus: false,
      retry: 2,
      staleTime: 5 * 60 * 1000,
      enabled: !!clientData,
    }
  );

  const handleRefresh = () => {
    refetch();
  };

  // Loading state
  if (clientLoading || metricsLoading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <img src={LOGO_URL} alt="Olexum" className="h-8 w-auto mx-auto mb-6 opacity-50" />
          <Loader2 size={24} className="animate-spin text-[#00ff88]/50 mx-auto mb-3" />
          <p className="text-sm text-white/25">Loading dashboard data...</p>
        </motion.div>
      </div>
    );
  }

  // Client not found
  if (!clientData) {
    return <ClientNotFound slug={clientSlug} />;
  }

  // Error state
  if (isError || !liveData) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-md mx-auto px-6"
        >
          <img src={LOGO_URL} alt="Olexum" className="h-8 w-auto mx-auto mb-8 opacity-50" />
          <AlertTriangle size={32} className="text-yellow-500/60 mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-white/80 mb-3">Unable to Load Data</h1>
          <p className="text-sm text-white/30 mb-6 leading-relaxed">
            Could not connect to GoHighLevel. This may be a temporary issue.
          </p>
          <button
            onClick={handleRefresh}
            disabled={isFetching}
            className="inline-flex items-center gap-2 text-sm text-[#00ff88]/70 hover:text-[#00ff88] transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} />
            {isFetching ? "Retrying..." : "Try Again"}
          </button>
        </motion.div>
      </div>
    );
  }

  const { metrics, lastUpdated } = liveData;
  const isNonIntegrated = clientData.useExternalCRM;

  const clientConfig = {
    clientId: clientSlug,
    clientName: clientData.clientName,
    avgRevenuePerAppointment: clientData.avgRevenuePerAppointment,
    timezone: clientData.timezone,
  };

  return (
    <div className="min-h-screen bg-[#050505]">
      <div className="container pb-12">
        <DashboardHeader
          client={clientConfig}
          lastUpdated={lastUpdated}
          onRefresh={handleRefresh}
          isLoading={isFetching}
          isLive={true}
        />

        {/* Top Metrics Row — all key numbers in one compact strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
          {/* Revenue — always first, always prominent */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="dash-card p-5 relative overflow-hidden"
          >
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200px] h-[200px] pointer-events-none"
              style={{ background: "radial-gradient(circle, rgba(0,255,136,0.05) 0%, transparent 70%)" }}
            />
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-3">
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/30">
                  Est. Revenue
                </span>
                <TrendingUp size={16} className="text-[#00ff88]/70" />
              </div>
              <div className="glow-green text-3xl font-bold tabular-nums mb-1">
                {formatCurrency(metrics.estimatedRevenue)}
              </div>
              <p className="text-xs text-white/25">
                {formatCurrency(clientData.avgRevenuePerAppointment)} avg / appt
              </p>
            </div>
          </motion.div>

          {/* Total Calls */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="dash-card p-5 relative overflow-hidden"
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/30">
                Total Calls
              </span>
              <Phone size={16} className="text-[#3b82f6]/70" />
            </div>
            <div className="glow-blue text-3xl font-bold tabular-nums mb-1">
              {formatNumber(metrics.totalCalls)}
            </div>
            <p className="text-xs text-white/25">Last 30 days</p>
          </motion.div>

          {/* SMS Sent */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="dash-card p-5 relative overflow-hidden"
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/30">
                SMS Sent
              </span>
              <MessageSquare size={16} className="text-[#00ff88]/70" />
            </div>
            <div className="glow-green text-3xl font-bold tabular-nums mb-1">
              {formatNumber(metrics.smsSent)}
            </div>
            <p className="text-xs text-white/25">
              {isNonIntegrated
                ? `${metrics.smsBreakdown.bookingLink} booking links`
                : `${metrics.smsBreakdown.bookingLink} booking links`
              }
            </p>
          </motion.div>

          {/* 4th card: differs by client type */}
          {isNonIntegrated ? (
            /* Non-integrated: Booking Link Conversions */
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="dash-card p-5 relative overflow-hidden"
            >
              <div className="flex items-start justify-between mb-3">
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/30">
                  Est. Bookings
                </span>
                <Link2 size={16} className="text-[#a78bfa]/70" />
              </div>
              <div className="text-3xl font-bold tabular-nums mb-1 text-white/90">
                ~{Math.round(metrics.smsBreakdown.bookingLink * 0.3)}
              </div>
              <p className="text-xs text-white/25">30% of {metrics.smsBreakdown.bookingLink} links sent</p>
            </motion.div>
          ) : (
            /* Integrated: Appointments Completed */
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="dash-card p-5 relative overflow-hidden"
            >
              <div className="flex items-start justify-between mb-3">
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/30">
                  Appts Booked
                </span>
                <CalendarCheck size={16} className="text-[#a78bfa]/70" />
              </div>
              <div className="text-3xl font-bold tabular-nums mb-1 text-white/90">
                {formatNumber(metrics.appointmentsCompleted)}
              </div>
              <p className="text-xs text-white/25">Confirmed appointments</p>
            </motion.div>
          )}
        </div>

        {/* Avg Call Duration — small inline stat */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="flex items-center gap-2 mb-3 px-1"
        >
          <Clock size={12} className="text-white/20" />
          <span className="text-[11px] text-white/25">
            Avg call duration: <span className="text-white/50 font-medium">{formatDuration(metrics.avgCallDuration)}</span>
          </span>
        </motion.div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-3">
          <CallsChart data={metrics.callsByDay} />
          <RevenueChart data={metrics.revenueByDay} />
        </div>

        {/* Bottom Row: Peak Hours + SMS Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-3">
          <TopCallHours data={metrics.topCallHours} totalCalls={metrics.totalCalls} />
          <SMSBreakdown totalSMS={metrics.smsSent} breakdown={metrics.smsBreakdown} />
        </div>

        {/* Footer */}
        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="mt-8 pt-5 border-t border-white/[0.04] flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <img src={LOGO_URL} alt="Olexum" className="h-4 w-auto opacity-40" />
            <span className="text-[11px] text-white/15">AI Voice Agent Revenue Recovery</span>
          </div>
          <span className="text-[10px] text-white/10">
            Live data from GoHighLevel
          </span>
        </motion.footer>
      </div>
    </div>
  );
}
