export interface CallLog {
  id: string;
  contactName: string;
  contactPhone: string;
  duration: number; // seconds
  status: "answered" | "missed" | "voicemail";
  outcome: "appointment_booked" | "callback_scheduled" | "info_provided" | "no_action" | "transferred";
  timestamp: string;
  agentName: string;
}

export interface AppointmentEvent {
  id: string;
  contactName: string;
  contactPhone: string;
  title: string;
  startTime: string;
  endTime: string;
  status: "confirmed" | "pending" | "cancelled" | "completed" | "no_show";
  calendarName: string;
}

export interface ClientConfig {
  clientId: string;
  clientName: string;
  logoUrl?: string;
  avgRevenuePerAppointment: number;
  timezone: string;
}

export interface DashboardMetrics {
  totalCalls: number;
  answeredCalls: number;
  missedCalls: number;
  voicemailCalls: number;
  answerRate: number;
  appointmentsBooked: number;
  appointmentsCompleted: number;
  appointmentsCancelled: number;
  estimatedRevenue: number;
  avgCallDuration: number; // seconds
  smsSent: number;
  smsBreakdown: {
    bookingLink: number;
    callback: number;
    textOnlyLine: number;
    voicemail: number;
    rescheduleLink: number;
    other: number;
  };
  topCallHours: { hour: number; count: number }[];
  callsByDay: { date: string; total: number; answered: number; missed: number }[];
  revenueByDay: { date: string; revenue: number }[];
}

export interface DashboardData {
  client: ClientConfig;
  metrics: DashboardMetrics;
  recentCalls: CallLog[];
  upcomingAppointments: AppointmentEvent[];
  lastUpdated: string;
}
