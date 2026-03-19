import { motion } from "framer-motion";
import { TrendingUp } from "lucide-react";
import { formatCurrency } from "@/lib/formatters";

interface HeroMetricProps {
  revenue: number;
  completedAppointments: number;
  avgRevenuePerAppointment: number;
  hideAppointmentCount?: boolean;
}

export default function HeroMetric({ revenue, completedAppointments, avgRevenuePerAppointment, hideAppointmentCount }: HeroMetricProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="dash-card relative overflow-hidden p-8 lg:p-10 h-full"
    >
      {/* Subtle radial glow behind the number */}
      <div
        className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(0,255,136,0.06) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded flex items-center justify-center bg-[#00ff88]/8 border border-[#00ff88]/10">
            <TrendingUp size={16} className="text-[#00ff88]" />
          </div>
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/30">
            Estimated Revenue Generated
          </span>
        </div>

        <div className="glow-green text-5xl lg:text-6xl font-bold tabular-nums mb-4">
          {formatCurrency(revenue)}
        </div>

        <div className="flex items-center gap-5 text-sm text-white/30">
          {!hideAppointmentCount && (
            <>
              <span>
                <span className="text-white/60 font-medium">{completedAppointments}</span> completed appointments
              </span>
              <span className="text-white/8">|</span>
            </>
          )}
          <span>
            <span className="text-white/60 font-medium">{formatCurrency(avgRevenuePerAppointment)}</span> avg per appointment
          </span>
        </div>
      </div>
    </motion.div>
  );
}
