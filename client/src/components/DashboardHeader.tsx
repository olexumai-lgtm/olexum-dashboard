import { motion } from "framer-motion";
import { RefreshCw, Wifi } from "lucide-react";
import type { ClientConfig } from "@/lib/types";

const LOGO_URL = "https://files.manuscdn.com/user_upload_by_module/session_file/310519663309562810/gSByMzFOzKdTnjZW.png";

interface DashboardHeaderProps {
  client: ClientConfig;
  lastUpdated: string;
  onRefresh: () => void;
  isLoading: boolean;
  isLive?: boolean;
}

export default function DashboardHeader({ client, lastUpdated, onRefresh, isLoading, isLive = false }: DashboardHeaderProps) {
  const formattedTime = new Date(lastUpdated).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="flex items-center justify-between py-6 border-b border-white/[0.04] mb-6"
    >
      <div className="flex items-center gap-4">
        <img
          src={LOGO_URL}
          alt="Olexum"
          className="h-14 w-auto"
        />
        <div className="w-px h-9 bg-white/[0.08]" />
        <div>
          <h1 className="text-base font-semibold text-white/90 leading-tight">{client.clientName}</h1>
          <p className="text-[11px] text-white/25 tracking-wide">AI Voice Agent Performance</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Live indicator */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border ${isLive ? "border-[#00ff88]/15" : "border-yellow-500/15"}`}>
          <div className="relative">
            <div className={`w-1.5 h-1.5 rounded-full ${isLive ? "bg-[#00ff88]" : "bg-yellow-500"}`} />
            {isLive && <div className="absolute inset-0 w-1.5 h-1.5 rounded-full bg-[#00ff88] animate-ping opacity-40" />}
          </div>
          <span className={`text-[10px] font-medium uppercase tracking-widest ${isLive ? "text-[#00ff88]/70" : "text-yellow-500/70"}`}>
            {isLive ? "Live" : "Demo"}
          </span>
        </div>

        {/* Last updated */}
        <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-white/20">
          <Wifi size={11} />
          <span>{formattedTime}</span>
        </div>

        {/* Refresh button */}
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="w-7 h-7 rounded flex items-center justify-center bg-white/[0.03] hover:bg-white/[0.06] transition-colors border border-white/[0.04]"
        >
          <RefreshCw size={12} className={`text-white/40 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>
    </motion.header>
  );
}
