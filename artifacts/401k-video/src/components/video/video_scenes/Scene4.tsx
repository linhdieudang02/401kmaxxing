import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene4() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),
      setTimeout(() => setPhase(2), 1200),
      setTimeout(() => setPhase(3), 2200),
      setTimeout(() => setPhase(4), 7000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 bg-bg-light flex flex-col items-center justify-center text-center overflow-hidden"
      initial={{ opacity: 0, y: '100%' }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, filter: 'blur(20px)' }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full border-4 border-accent-light"
            initial={{ width: 0, height: 0, opacity: 1 }}
            animate={phase >= 1 ? { width: '80vw', height: '80vw', opacity: 0 } : { width: 0, height: 0, opacity: 1 }}
            transition={{ delay: i * 0.8, duration: 3, repeat: Infinity, ease: 'easeOut' }}
          />
        ))}
      </div>

      <motion.div
        className="relative z-10 w-40 h-40 rounded-[2rem] bg-accent flex items-center justify-center mb-10 shadow-2xl shadow-accent/40 rotate-12"
        initial={{ scale: 0, rotate: -180 }}
        animate={phase >= 1 ? { scale: 1, rotate: 12 } : { scale: 0, rotate: -180 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
      >
        <svg className="w-20 h-20 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      </motion.div>

      <motion.h2
        className="relative z-10 text-[5vw] font-display font-extrabold text-primary mb-6"
        initial={{ opacity: 0, scale: 0.5, y: 50 }}
        animate={phase >= 2 ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.5, y: 50 }}
        transition={{ type: 'spring', stiffness: 250, damping: 20 }}
      >
        Automated Signals
      </motion.h2>

      <motion.p
        className="relative z-10 text-[2.2vw] text-text-primary/70 max-w-[60vw] font-medium bg-white px-8 py-4 rounded-full shadow-lg shadow-lavender"
        initial={{ opacity: 0, y: 50 }}
        animate={phase >= 3 ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
      >
        Compute drift scores & trigger rebalance recommendations effortlessly.
      </motion.p>
    </motion.div>
  );
}