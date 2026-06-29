import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const REGIMES = [
  "BULL MARKET",
  "HIGH INFLATION",
  "RECESSION",
  "RATE CUTS"
];

export function Scene3() {
  const [phase, setPhase] = useState(0);
  const [regimeIdx, setRegimeIdx] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),
      setTimeout(() => setPhase(2), 1200),
      setTimeout(() => setPhase(3), 2500),
    ];
    
    const interval = setInterval(() => {
      setRegimeIdx(prev => (prev + 1) % REGIMES.length);
    }, 1000);

    return () => {
      timers.forEach(t => clearTimeout(t));
      clearInterval(interval);
    };
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden bg-primary text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1 }}
      transition={{ duration: 0.8 }}
    >
      <motion.h2 
        className="absolute top-16 left-10 text-[3vw] font-display font-extrabold text-accent"
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: phase >= 1 ? 1 : 0, x: phase >= 1 ? 0 : -30 }}
      >
        Regime Intelligence
      </motion.h2>

      <div className="flex flex-col items-center justify-center z-10">
        <motion.div 
          className="text-[1.5vw] font-mono text-white/50 mb-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: phase >= 1 ? 1 : 0 }}
        >
          DETECTING CURRENT MARKET REGIME...
        </motion.div>

        <div className="h-[12vw] flex items-center justify-center overflow-hidden">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={regimeIdx}
              className="text-[6vw] font-black tracking-tighter bg-accent px-8 py-2 rounded-2xl"
              initial={{ y: 80, opacity: 0, rotateX: 45 }}
              animate={{ y: 0, opacity: 1, rotateX: 0 }}
              exit={{ y: -80, opacity: 0, rotateX: -45 }}
              transition={{ duration: 0.5, type: 'spring', bounce: 0.3 }}
            >
              {REGIMES[regimeIdx]}
            </motion.div>
          </AnimatePresence>
        </div>

        <motion.div 
          className="mt-12 flex gap-4 overflow-hidden w-full max-w-[80vw]"
          initial={{ opacity: 0 }}
          animate={{ opacity: phase >= 2 ? 1 : 0 }}
        >
          {['CPI prints higher', 'Fed signals pause', 'Tech earnings beat'].map((news, i) => (
            <motion.div 
              key={i}
              className="bg-white/10 px-6 py-3 rounded-lg font-mono text-[1.2vw] whitespace-nowrap"
              animate={{ x: ['100%', '-100%'] }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear', delay: i * 2 }}
            >
              {news}
            </motion.div>
          ))}
        </motion.div>

        <motion.div 
          className="absolute bottom-16 text-[2.5vw] font-bold"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: phase >= 3 ? 1 : 0, y: phase >= 3 ? 0 : 20 }}
          transition={{ type: 'spring' }}
        >
          8 distinct regimes modeled.
        </motion.div>
      </div>
    </motion.div>
  );
}
