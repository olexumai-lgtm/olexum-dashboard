import { motion } from "framer-motion";
import { Calendar, Clock } from "lucide-react";
import type { AppointmentEvent } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/formatters";

interface UpcomingAppointmentsProps {
  appointments: AppointmentEvent[];
}

const statusStyles: Record<string, string> = {
  confirmed: "bg-[#00ff88]/10 text-[#00ff88]",
  pending: "bg-[#f59e0b]/10 text-[#f59e0b]",
  completed: "bg-[#3b82f6]/10 text-[#3b82f6]",
  cancelled: "bg-[#ef4444]/10 text-[#ef4444]",
  no_show: "bg-[#ef4444]/10 text-[#ef4444]",
};

export default function UpcomingAppointments({ appointments }: UpcomingAppointmentsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.6 }}
      className="glass-card gradient-border p-6"
    >
      <h3 className="text-sm font-semibold uppercase tracking-[0.1em] text-white/40 mb-6">
        Upcoming Appointments
      </h3>
      {appointments.length === 0 ? (
        <div className="text-center py-8 text-white/20 text-sm">
          No upcoming appointments
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map((apt, i) => (
            <motion.div
              key={apt.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.6 + i * 0.05 }}
              className="flex items-center gap-4 py-3 px-3 rounded-lg hover:bg-white/[0.03] transition-colors"
            >
              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-[#3b82f6]/10">
                <Calendar size={16} className="text-[#3b82f6]" />
              </div>

              <div className="flex-1 min-w-0">
                <span className="font-medium text-sm text-white/90 truncate block">{apt.contactName}</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <Clock size={11} className="text-white/30" />
                  <span className="text-xs text-white/30">
                    {formatDate(apt.startTime)} · {formatTime(apt.startTime)}
                  </span>
                </div>
              </div>

              <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${statusStyles[apt.status] || statusStyles.pending}`}>
                {apt.status.replace("_", " ")}
              </span>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
