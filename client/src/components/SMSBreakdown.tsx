import { motion } from "framer-motion";
import { MessageSquare, PhoneCall, Link2, PhoneOff, CalendarClock } from "lucide-react";

interface SMSBreakdownProps {
  totalSMS: number;
  breakdown: {
    bookingLink: number;
    callback: number;
    textOnlyLine: number;
    voicemail: number;
    rescheduleLink: number;
    other: number;
  };
}

const smsItems = [
  { key: "bookingLink" as const, label: "Booking Link", icon: Link2, color: "#00ff88" },
  { key: "textOnlyLine" as const, label: "Text Only Line", icon: MessageSquare, color: "#3b82f6" },
  { key: "rescheduleLink" as const, label: "Reschedule Link", icon: CalendarClock, color: "#a78bfa" },
] as const;

const otherItems = [
  { key: "callback" as const, label: "Callback", icon: PhoneCall, color: "#f59e0b" },
  { key: "voicemail" as const, label: "Voicemail", icon: PhoneOff, color: "#ef4444" },
] as const;

export default function SMSBreakdown({ totalSMS, breakdown }: SMSBreakdownProps) {
  const maxCount = Math.max(
    breakdown.bookingLink,
    breakdown.callback,
    breakdown.textOnlyLine,
    breakdown.voicemail,
    breakdown.rescheduleLink,
    breakdown.other,
    1
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className="dash-card p-6"
    >
      {/* SMS Actions */}
      <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/30 mb-5">
        SMS Actions
      </h3>
      <div className="space-y-3 mb-6">
        {smsItems.map((item, i) => {
          const count = breakdown[item.key];
          return (
            <div key={item.key} className="flex items-center gap-3">
              <div
                className="w-7 h-7 rounded flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${item.color}10`, border: `1px solid ${item.color}15` }}
              >
                <item.icon size={13} style={{ color: item.color }} />
              </div>
              <span className="text-xs text-white/50 w-28 shrink-0">{item.label}</span>
              <div className="flex-1 h-5 bg-white/[0.02] rounded overflow-hidden relative">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(count / maxCount) * 100}%` }}
                  transition={{ duration: 0.8, delay: 0.6 + i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
                  className="h-full rounded"
                  style={{
                    background: `linear-gradient(90deg, ${item.color}40, ${item.color}15)`,
                  }}
                />
                <div className="absolute inset-0 flex items-center px-2">
                  <span className="text-[10px] font-medium text-white/50 tabular-nums">{count}</span>
                </div>
              </div>
            </div>
          );
        })}
        {breakdown.other > 0 && (
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded flex items-center justify-center shrink-0 bg-white/[0.03] border border-white/[0.06]">
              <MessageSquare size={13} className="text-white/30" />
            </div>
            <span className="text-xs text-white/50 w-28 shrink-0">Other SMS</span>
            <div className="flex-1 h-5 bg-white/[0.02] rounded overflow-hidden relative">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(breakdown.other / maxCount) * 100}%` }}
                transition={{ duration: 0.8, delay: 0.9, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="h-full rounded bg-white/[0.06]"
              />
              <div className="absolute inset-0 flex items-center px-2">
                <span className="text-[10px] font-medium text-white/50 tabular-nums">{breakdown.other}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="border-t border-white/[0.04] my-5" />

      {/* Other Actions */}
      <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/30 mb-5">
        Other Actions
      </h3>
      <div className="space-y-3">
        {otherItems.map((item, i) => {
          const count = breakdown[item.key];
          return (
            <div key={item.key} className="flex items-center gap-3">
              <div
                className="w-7 h-7 rounded flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${item.color}10`, border: `1px solid ${item.color}15` }}
              >
                <item.icon size={13} style={{ color: item.color }} />
              </div>
              <span className="text-xs text-white/50 w-28 shrink-0">{item.label}</span>
              <div className="flex-1 h-5 bg-white/[0.02] rounded overflow-hidden relative">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(count / maxCount) * 100}%` }}
                  transition={{ duration: 0.8, delay: 1.0 + i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
                  className="h-full rounded"
                  style={{
                    background: `linear-gradient(90deg, ${item.color}40, ${item.color}15)`,
                  }}
                />
                <div className="absolute inset-0 flex items-center px-2">
                  <span className="text-[10px] font-medium text-white/50 tabular-nums">{count}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
