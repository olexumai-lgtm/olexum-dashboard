import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, ArrowRight, AlertCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";

const LOGO_URL = "https://files.manuscdn.com/user_upload_by_module/session_file/310519663309562810/gSByMzFOzKdTnjZW.png";

interface PinGateProps {
  slug: string;
  clientName: string;
  onUnlocked: () => void;
}

export default function PinGate({ slug, clientName, onUnlocked }: PinGateProps) {
  const [pin, setPin] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const verifyPin = trpc.dashboard.verifyPin.useMutation();

  // Focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) {
      // Handle paste
      const chars = value.replace(/\D/g, "").split("").slice(0, 6);
      const newPin = [...pin];
      chars.forEach((char, i) => {
        if (index + i < 6) newPin[index + i] = char;
      });
      setPin(newPin);
      setError("");
      const nextIndex = Math.min(index + chars.length, 5);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    const digit = value.replace(/\D/g, "");
    const newPin = [...pin];
    newPin[index] = digit;
    setPin(newPin);
    setError("");

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === "Enter") {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    const fullPin = pin.join("");
    if (fullPin.length < 4) {
      setError("Please enter your access code");
      return;
    }

    setIsVerifying(true);
    setError("");

    try {
      const result = await verifyPin.mutateAsync({ slug, pin: fullPin });
      if (result.valid) {
        // Store in sessionStorage so they don't have to re-enter during this session
        sessionStorage.setItem(`pin_${slug}`, fullPin);
        onUnlocked();
      } else {
        setError("Invalid access code");
        setPin(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      }
    } catch {
      setError("Verification failed. Please try again.");
      setPin(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="text-center max-w-sm mx-auto px-6"
      >
        <img src={LOGO_URL} alt="Olexum" className="h-14 w-auto mx-auto mb-8" />

        <div className="w-12 h-12 rounded-full bg-white/[0.03] border border-white/[0.06] flex items-center justify-center mx-auto mb-6">
          <Lock size={20} className="text-white/30" />
        </div>

        <h1 className="text-lg font-semibold text-white/80 mb-1">{clientName}</h1>
        <p className="text-sm text-white/25 mb-8">Enter your access code to view the dashboard</p>

        {/* PIN Input */}
        <div className="flex items-center justify-center gap-2 mb-6">
          {pin.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputRefs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className="w-11 h-13 text-center text-lg font-semibold bg-white/[0.03] border border-white/[0.08] rounded-lg text-white/90 focus:border-[#00ff88]/30 focus:outline-none focus:ring-1 focus:ring-[#00ff88]/20 transition-all"
            />
          ))}
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="flex items-center justify-center gap-2 text-sm text-red-400/80 mb-4"
            >
              <AlertCircle size={14} />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={isVerifying}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#00ff88]/10 border border-[#00ff88]/15 text-[#00ff88]/80 text-sm font-medium hover:bg-[#00ff88]/15 hover:text-[#00ff88] transition-all disabled:opacity-50"
        >
          {isVerifying ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-[#00ff88]/30 border-t-[#00ff88] rounded-full animate-spin" />
              Verifying...
            </>
          ) : (
            <>
              Access Dashboard
              <ArrowRight size={14} />
            </>
          )}
        </button>

        <p className="text-[10px] text-white/10 mt-8">
          Contact your Olexum representative if you need access
        </p>
      </motion.div>
    </div>
  );
}
