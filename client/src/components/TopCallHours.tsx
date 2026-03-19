import { motion } from "framer-motion";
import type { DashboardMetrics } from "@/lib/types";

interface TopCallHoursProps {
  data: DashboardMetrics["topCallHours"];
  totalCalls: number;
}

function formatHour(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour === 12) return "12 PM";
  if (hour < 12) return `${hour} AM`;
  return `${hour - 12} PM`;
}

export default function TopCallHours({ data, totalCalls }: TopCallHoursProps) {
  const maxCount = Math.max(...data.map(d => d.count), 1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.45 }}
      className="dash-card p-6"
    >
      <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/30 mb-6">
        Peak Call Hours
      </h3>
      <div className="space-y-3">
        {data.map((item, i) => (
          <div key={item.hour} className="flex items-center gap-3">
            <span className="text-[11px] text-white/30 w-12 shrink-0 tabular-nums">{formatHour(item.hour)}</span>
            <div className="flex-1 h-5 bg-white/[0.02] rounded overflow-hidden relative">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(item.count / maxCount) * 100}%` }}
                transition={{ duration: 0.8, delay: 0.5 + i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="h-full rounded"
                style={{
                  background: `linear-gradient(90deg, rgba(0,255,136,${0.25 - i * 0.03}), rgba(0,255,136,${0.1 - i * 0.01}))`,
                }}
              />
              <div className="absolute inset-0 flex items-center px-2">
                <span className="text-[10px] font-medium text-white/50 tabular-nums">{item.count} calls</span>
              </div>
            </div>
            <span className="text-[10px] text-white/15 w-8 text-right tabular-nums shrink-0">
              {totalCalls > 0 ? Math.round((item.count / totalCalls) * 100) : 0}%
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
