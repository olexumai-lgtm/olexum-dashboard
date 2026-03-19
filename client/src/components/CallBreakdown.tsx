import { motion } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type { DashboardMetrics } from "@/lib/types";

interface CallBreakdownProps {
  metrics: DashboardMetrics;
}

const COLORS = ["#00ff88", "#ef4444", "#f59e0b"];

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload || !payload[0]) return null;
  return (
    <div className="glass-card p-3 !bg-[#0d0d1a]/95 border border-white/10 text-sm">
      <p style={{ color: payload[0].payload.fill }} className="font-semibold">
        {payload[0].name}: {payload[0].value}
      </p>
    </div>
  );
}

export default function CallBreakdown({ metrics }: CallBreakdownProps) {
  const data = [
    { name: "Answered", value: metrics.answeredCalls },
    { name: "Missed", value: metrics.missedCalls },
    { name: "Voicemail", value: metrics.voicemailCalls },
  ];

  const total = metrics.totalCalls;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.35 }}
      className="glass-card gradient-border p-6"
    >
      <h3 className="text-sm font-semibold uppercase tracking-[0.1em] text-white/40 mb-6">
        Call Breakdown
      </h3>
      <div className="flex items-center gap-6">
        <div className="w-[160px] h-[160px] relative shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={72}
                paddingAngle={3}
                dataKey="value"
                stroke="none"
              >
                {data.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-2xl font-bold text-white tabular-nums">{total}</div>
              <div className="text-[10px] text-white/30 uppercase tracking-wider">Total</div>
            </div>
          </div>
        </div>

        <div className="space-y-3 flex-1">
          {data.map((entry, i) => (
            <div key={entry.name} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                <span className="text-sm text-white/60">{entry.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-white/90 tabular-nums">{entry.value}</span>
                <span className="text-xs text-white/30 tabular-nums w-10 text-right">
                  {total > 0 ? Math.round((entry.value / total) * 100) : 0}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
