import { motion } from "framer-motion";
import { type LucideIcon } from "lucide-react";

interface MetricCardProps {
  label: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  glowColor?: "green" | "blue" | "red" | "default";
  delay?: number;
}

const glowClasses = {
  green: "glow-green",
  blue: "glow-blue",
  red: "glow-red",
  default: "text-white/90",
};

const iconClasses = {
  green: "text-[#00ff88]/70",
  blue: "text-[#3b82f6]/70",
  red: "text-[#ef4444]/70",
  default: "text-white/30",
};

export default function MetricCard({ label, value, subtitle, icon: Icon, glowColor = "default", delay = 0 }: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: delay * 0.08, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="dash-card p-5 relative overflow-hidden"
    >
      <div className="flex items-start justify-between mb-3">
        <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/30">
          {label}
        </span>
        <Icon size={16} className={iconClasses[glowColor]} />
      </div>

      <div className={`text-3xl font-bold tabular-nums mb-1 ${glowClasses[glowColor]}`}>
        {value}
      </div>

      {subtitle && (
        <p className="text-xs text-white/25">{subtitle}</p>
      )}
    </motion.div>
  );
}
