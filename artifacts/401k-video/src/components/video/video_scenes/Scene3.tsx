import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene3() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
      setTimeout(() => setPhase(3), 8000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const allocations = [
    { ticker: 'SPY', weight: 45, color: 'bg-accent' },
    { ticker: 'QQQ', weight: 25, color: 'bg-secondary' },
    { ticker: 'TLT', weight: 20, color: 'bg-primary' },
    { ticker: 'GLD', weight: 10, color: 'bg-lavender' },
  ];

  return (
    <motion.div
      className="absolute inset-0 bg-bg-light"
      initial={{ opacity: 0, x: '100%' }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, y: '-100%' }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="absolute inset-0 flex items-center justify-between px-[10vw]">
        <div className="w-1/2">
          <motion.h2
            className="text-[4.5vw] font-display font-extrabold text-primary mb-6 leading-tight"
            initial={{ opacity: 0, scale: 0.8, rotate: -5 }}
            animate={phase >= 1 ? { opacity: 1, scale: 1, rotate: 0 } : { opacity: 0, scale: 0.8, rotate: -5 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          >
            Regime-Adjusted <br />
            <span className="text-accent bg-accent-light/50 px-4 py-1 rounded-2xl">Allocations.</span>
          </motion.h2>
          <motion.p
            className="text-[2vw] text-text-primary/70 font-medium"
            initial={{ opacity: 0, y: 20 }}
            animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            Playful, targeted ETF weights tailored to client risk profiles and the current market regime.
          </motion.p>
        </div>

        <div className="w-5/12 relative h-[60vh] flex flex-col justify-center gap-6">
          {allocations.map((alloc, i) => (
            <motion.div
              key={alloc.ticker}
              className="relative bg-white rounded-full p-2 flex items-center shadow-lg shadow-accent-light/30 border-2 border-lavender"
              initial={{ opacity: 0, x: 100 }}
              animate={phase >= 2 ? { opacity: 1, x: 0 } : { opacity: 0, x: 100 }}
              transition={{ delay: phase >= 2 ? i * 0.15 : 0, type: 'spring', stiffness: 250, damping: 20 }}
            >
              <div className="w-20 text-center font-bold text-[1.5vw] text-primary">{alloc.ticker}</div>
              <div className="flex-1 bg-lavender rounded-full h-8 overflow-hidden relative">
                <motion.div 
                  className={`absolute top-0 bottom-0 left-0 ${alloc.color} rounded-full shadow-inner`}
                  initial={{ width: 0 }}
                  animate={phase >= 2 ? { width: `${alloc.weight}%` } : { width: 0 }}
                  transition={{ delay: phase >= 2 ? i * 0.15 + 0.3 : 0, type: 'spring', stiffness: 100, damping: 15 }}
                />
              </div>
              <div className="w-20 text-center font-bold text-[1.5vw] text-accent">{alloc.weight}%</div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}