import { motion } from "framer-motion";
import { Phone, PhoneMissed, Voicemail, CalendarCheck, ArrowRight, Clock, MessageSquare } from "lucide-react";
import type { CallLog } from "@/lib/types";
import { formatRelativeTime, formatDurationShort } from "@/lib/formatters";

interface RecentCallsProps {
  calls: CallLog[];
}

const statusConfig = {
  answered: { icon: Phone, color: "text-[#00ff88]", bg: "bg-[#00ff88]/10", label: "Answered" },
  missed: { icon: PhoneMissed, color: "text-[#ef4444]", bg: "bg-[#ef4444]/10", label: "Missed" },
  voicemail: { icon: Voicemail, color: "text-[#f59e0b]", bg: "bg-[#f59e0b]/10", label: "Voicemail" },
};

const outcomeLabels: Record<string, { label: string; icon: typeof CalendarCheck }> = {
  appointment_booked: { label: "Appointment Booked", icon: CalendarCheck },
  callback_scheduled: { label: "Callback Scheduled", icon: Clock },
  info_provided: { label: "Info Provided", icon: MessageSquare },
  transferred: { label: "Transferred", icon: ArrowRight },
  no_action: { label: "No Action", icon: Phone },
};

export default function RecentCalls({ calls }: RecentCallsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className="glass-card gradient-border p-6"
    >
      <h3 className="text-sm font-semibold uppercase tracking-[0.1em] text-white/40 mb-6">
        Recent Activity
      </h3>
      <div className="space-y-1">
        {calls.slice(0, 10).map((call, i) => {
          const config = statusConfig[call.status];
          const StatusIcon = config.icon;
          const outcome = outcomeLabels[call.outcome] || outcomeLabels.no_action;

          return (
            <motion.div
              key={call.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.5 + i * 0.05 }}
              className="flex items-center gap-4 py-3 px-3 rounded-lg hover:bg-white/[0.03] transition-colors"
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${config.bg}`}>
                <StatusIcon size={16} className={config.color} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-white/90 truncate">{call.contactName}</span>
                  {call.outcome === "appointment_booked" && (
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#00ff88]/10 text-[#00ff88]">
                      Booked
                    </span>
                  )}
                </div>
                <p className="text-xs text-white/30 mt-0.5">
                  {call.contactPhone}
                  {call.duration > 0 && ` · ${formatDurationShort(call.duration)}`}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="text-xs text-white/40">{formatRelativeTime(call.timestamp)}</p>
                <p className={`text-[10px] mt-0.5 ${config.color} opacity-60`}>{config.label}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
