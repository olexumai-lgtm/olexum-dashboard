import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { DashboardMetrics } from "@/lib/types";
import { getShortDate, formatCurrency } from "@/lib/formatters";

interface RevenueChartProps {
  data: DashboardMetrics["revenueByDay"];
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload) return null;
  return (
    <div className="p-3 bg-[#0c0c0c] border border-white/8 rounded text-sm">
      <p className="text-white/50 mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} style={{ color: entry.color }} className="font-semibold">
          Revenue: {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  );
}

export default function RevenueChart({ data }: RevenueChartProps) {
  const chartData = data.map(d => ({
    date: getShortDate(d.date),
    Revenue: d.revenue,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="dash-card p-6"
    >
      <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/30 mb-6">
        Estimated Revenue — This Month
      </h3>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="blueBarGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00ff88" stopOpacity={0.7} />
                <stop offset="100%" stopColor="#00ff88" stopOpacity={0.25} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
            <XAxis
              dataKey="date"
              tick={{ fill: "rgba(255,255,255,0.2)", fontSize: 10 }}
              axisLine={{ stroke: "rgba(255,255,255,0.05)" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "rgba(255,255,255,0.2)", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `$${v}`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar
              dataKey="Revenue"
              fill="url(#blueBarGradient)"
              radius={[3, 3, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
