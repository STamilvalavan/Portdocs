import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { MonitorX } from "lucide-react";

const MobileRestricted: React.FC = () => {
  useEffect(() => {
    // If user resizes to desktop, redirect back to home (or another page)
    const handleResize = () => {
      if (window.innerWidth > 425) {
        window.location.href = "/";
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white p-6">
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="text-center space-y-6 max-w-sm"
      >
        <motion.div
          initial={{ rotate: -10, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          transition={{ duration: 0.8 }}
          className="flex justify-center"
        >
          <MonitorX className="w-20 h-20 text-red-500 drop-shadow-lg" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-3xl font-bold tracking-wide"
        >
          This Site Isn't Accessible on Mobile
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-gray-300 text-base leading-relaxed"
        >
          Please use a <span className="text-white font-semibold">Laptop</span> or{" "}
          <span className="text-white font-semibold">Desktop</span> device to
          access this site for the best experience.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-6"
        >
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 rounded-2xl bg-red-600 hover:bg-red-700 transition-all text-white font-medium shadow-lg shadow-red-500/30"
          >
            Refresh Page
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-xs text-gray-500 mt-8"
        >
          © {new Date().getFullYear()} Your Company. All rights reserved.
        </motion.div>
      </motion.div>
    </div>
  );
};

export default MobileRestricted;
