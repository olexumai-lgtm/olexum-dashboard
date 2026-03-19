/*
 * Client Index Page
 * 
 * Lists all registered clients with links to their dashboards.
 * This page is for internal use (Olexum admin) — not client-facing.
 * Route: /
 */

import { motion } from "framer-motion";
import { ArrowRight, LayoutDashboard, Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";

const LOGO_URL = "https://files.manuscdn.com/user_upload_by_module/session_file/310519663309562810/gSByMzFOzKdTnjZW.png";

export default function ClientIndex() {
  const [, setLocation] = useLocation();
  const { data: clients, isLoading } = trpc.clients.list.useQuery(undefined, {
    refetchOnWindowFocus: false,
  });

  return (
    <div className="min-h-screen bg-[#050505]">
      <div className="container max-w-3xl py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <img src={LOGO_URL} alt="Olexum" className="h-14 w-auto mb-6 opacity-60" />
          <h1 className="text-xl font-semibold text-white/80 mb-2">Client Dashboards</h1>
          <p className="text-sm text-white/25">
            Select a client to view their AI Voice Agent performance dashboard.
          </p>
        </motion.div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={20} className="animate-spin text-[#00ff88]/50" />
          </div>
        )}

        {/* Client List */}
        {clients && (
          <div className="space-y-2">
            {clients.map((client, i) => (
              <motion.button
                key={client.slug}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                onClick={() => setLocation(`/${client.slug}`)}
                className="w-full dash-card p-5 flex items-center justify-between group text-left"
              >
                <div className="flex items-center gap-4">
                  <div className="w-9 h-9 rounded flex items-center justify-center bg-[#00ff88]/5 border border-[#00ff88]/10">
                    <LayoutDashboard size={16} className="text-[#00ff88]/60" />
                  </div>
                  <div>
                    <h2 className="text-sm font-medium text-white/80 group-hover:text-white transition-colors">
                      {client.clientName}
                    </h2>
                    <p className="text-[11px] text-white/20 mt-0.5">
                      /{client.slug}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  size={16}
                  className="text-white/10 group-hover:text-white/40 group-hover:translate-x-1 transition-all"
                />
              </motion.button>
            ))}

            {clients.length === 0 && (
              <div className="text-center py-12">
                <p className="text-sm text-white/25">No clients configured yet.</p>
              </div>
            )}
          </div>
        )}

        {/* Footer hint */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-8 text-[11px] text-white/10 text-center"
        >
          Internal admin view — clients access their dashboard directly via their unique URL
        </motion.p>
      </div>
    </div>
  );
}
