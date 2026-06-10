import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene2() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
      setTimeout(() => setPhase(3), 8000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const regimes = ['Bull', 'Bear', 'Inflation', 'Recession', 'High Rates', 'Rate Cuts', 'Geopolitical', 'Neutral'];

  return (
    <motion.div
      className="absolute inset-0 bg-[#0A0F1C]"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, x: '-100%' }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      <video
        src={`${import.meta.env.BASE_URL}videos/regime-grid.mp4`}
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover opacity-30 mix-blend-screen"
      />

      <div className="absolute inset-0 flex flex-col justify-center px-[10vw]">
        <motion.h2
          className="text-[4vw] font-display font-bold text-white mb-12"
          initial={{ opacity: 0, x: -50 }}
          animate={phase >= 1 ? { opacity: 1, x: 0 } : { opacity: 0, x: -50 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          Detect Market Regimes <span className="text-accent-alt">Instantly.</span>
        </motion.h2>

        <div className="grid grid-cols-4 gap-6 w-full max-w-[70vw]">
          {regimes.map((regime, i) => (
            <motion.div
              key={regime}
              className="bg-[#1E293B]/60 backdrop-blur-md border border-[#3B82F6]/30 rounded-xl p-6 relative overflow-hidden"
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={phase >= 2 ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 30, scale: 0.9 }}
              transition={{ delay: phase >= 2 ? i * 0.1 : 0, type: 'spring', stiffness: 200, damping: 20 }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-[#3B82F6]/10 to-transparent" />
              <div className="relative z-10 font-mono text-[1.2vw] text-white">
                {regime.toUpperCase()}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
