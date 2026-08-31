'use client';

import { motion } from 'framer-motion';

interface StatusBannerProps {
  connected: boolean;
  message?: string;
}

export default function StatusBanner({ connected, message }: StatusBannerProps) {
  if (connected && !message) return null;

  return (
    <motion.div
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -50, opacity: 0 }}
      className={`fixed top-0 left-0 right-0 z-50 px-4 py-2 text-center text-sm font-medium
        ${connected
          ? 'bg-emerald-500/90 text-white'
          : 'bg-red-500/90 text-white'
        } backdrop-blur-sm`}
    >
      {!connected && (
        <span className="inline-flex items-center gap-2">
          <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Reconnecting…
        </span>
      )}
      {connected && message && <span>{message}</span>}
    </motion.div>
  );
}
