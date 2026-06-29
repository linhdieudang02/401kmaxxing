import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export function Scene5() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 1000),
      setTimeout(() => setPhase(3), 1800),
      setTimeout(() => setPhase(4), 2600),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center bg-primary text-white overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
    >
      <motion.div 
        className="text-[8vw] font-mono font-black text-accent"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: phase >= 1 ? 1 : 0.8, opacity: phase >= 1 ? 1 : 0 }}
        transition={{ type: 'spring', bounce: 0.5 }}
      >
        14.2%
      </motion.div>
      <motion.div 
        className="text-[2vw] font-mono text-white/60 -mt-2 mb-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: phase >= 1 ? 1 : 0 }}
      >
        DRIFT DETECTED
      </motion.div>

      <motion.div 
        className="bg-accent/20 border border-accent rounded-2xl p-6 w-[50vw] mb-8 relative overflow-hidden"
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: phase >= 2 ? 0 : -100, opacity: phase >= 2 ? 1 : 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      >
        <div className="text-[2vw] font-bold mb-4">FULL REBALANCE RECOMMENDED</div>
        <div className="grid grid-cols-3 gap-4 font-mono text-[1.2vw]">
          <div className="bg-green-500/20 text-green-400 p-2 rounded text-center">BUY SPY</div>
          <div className="bg-red-500/20 text-red-400 p-2 rounded text-center">SELL AGG</div>
          <div className="bg-white/10 text-white/80 p-2 rounded text-center">HOLD GLD</div>
        </div>
      </motion.div>

      <motion.div 
        className="bg-white text-primary rounded-xl p-4 flex items-center gap-4 w-[40vw] shadow-2xl"
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: phase >= 3 ? 0 : 50, opacity: phase >= 3 ? 1 : 0 }}
      >
        <div className="w-12 h-12 bg-lavender rounded-full flex items-center justify-center text-accent">
          ✉️
        </div>
        <div>
          <div className="font-bold text-[1.2vw]">Signal Alert Sent</div>
          <div className="text-[1vw] opacity-70">Client notified with 1-click execution link.</div>
        </div>
      </motion.div>
    </motion.div>
  );
}
