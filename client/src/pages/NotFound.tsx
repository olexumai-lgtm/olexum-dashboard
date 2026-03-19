import { motion } from "framer-motion";
import { useLocation } from "wouter";

const LOGO_URL = "https://files.manuscdn.com/user_upload_by_module/session_file/310519663309562810/gSByMzFOzKdTnjZW.png";

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center max-w-md mx-auto px-6"
      >
        <img src={LOGO_URL} alt="Olexum" className="h-8 w-auto mx-auto mb-8 opacity-50" />
        <h1 className="text-5xl font-bold text-white/10 mb-4">404</h1>
        <h2 className="text-lg font-semibold text-white/60 mb-3">Page Not Found</h2>
        <p className="text-sm text-white/25 mb-6 leading-relaxed">
          The page you are looking for does not exist or has been moved.
        </p>
        <button
          onClick={() => setLocation("/")}
          className="text-sm text-[#00ff88]/70 hover:text-[#00ff88] transition-colors"
        >
          Back to dashboards
        </button>
      </motion.div>
    </div>
  );
}
