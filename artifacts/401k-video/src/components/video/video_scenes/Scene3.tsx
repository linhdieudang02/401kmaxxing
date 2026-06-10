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

  return (
    <motion.div
      className="absolute inset-0 bg-[#0A0F1C]"
      initial={{ opacity: 0, x: '100%' }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, y: '-100%' }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      <video
        src={`${import.meta.env.BASE_URL}videos/portfolio-nodes.mp4`}
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover opacity-40 mix-blend-screen"
      />

      <div className="absolute inset-0 flex items-center justify-between px-[10vw]">
        <div className="w-1/2">
          <motion.h2
            className="text-[4vw] font-display font-bold text-white mb-6 leading-tight"
            initial={{ opacity: 0, y: 50 }}
            animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          >
            Regime-Adjusted <br />
            <span className="text-accent">Allocations.</span>
          </motion.h2>
          <motion.p
            className="text-[1.8vw] text-gray-400"
            initial={{ opacity: 0 }}
            animate={phase >= 1 ? { opacity: 1 } : { opacity: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            Generate targeted ETF weights tailored to client risk profiles and the current market regime.
          </motion.p>
        </div>

        <div className="w-5/12 relative h-[60vh]">
          {['SPY: 45%', 'QQQ: 25%', 'TLT: 20%', 'GLD: 10%'].map((alloc, i) => (
            <motion.div
              key={alloc}
              className="absolute left-0 right-0 bg-[#1E293B]/80 backdrop-blur-md border border-[#10B981]/40 rounded-xl p-6 flex justify-between items-center"
              style={{ top: `${i * 25}%` }}
              initial={{ opacity: 0, x: 100 }}
              animate={phase >= 2 ? { opacity: 1, x: 0 } : { opacity: 0, x: 100 }}
              transition={{ delay: phase >= 2 ? i * 0.15 : 0, type: 'spring', stiffness: 150, damping: 20 }}
            >
              <span className="font-mono text-[1.5vw] font-bold text-white">{alloc.split(':')[0]}</span>
              <span className="font-mono text-[1.5vw] text-accent">{alloc.split(':')[1]}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
