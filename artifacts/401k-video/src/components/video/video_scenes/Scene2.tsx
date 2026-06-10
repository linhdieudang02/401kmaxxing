import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene2() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),
      setTimeout(() => setPhase(2), 1200),
      setTimeout(() => setPhase(3), 8000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const regimes = [
    { name: 'Bull', emoji: '🚀', color: 'text-accent' },
    { name: 'Bear', emoji: '🐻', color: 'text-primary' },
    { name: 'Inflation', emoji: '🎈', color: 'text-secondary' },
    { name: 'Recession', emoji: '📉', color: 'text-primary' },
    { name: 'High Rates', emoji: '🏦', color: 'text-accent' },
    { name: 'Rate Cuts', emoji: '✂️', color: 'text-secondary' },
    { name: 'Geopolitics', emoji: '🌍', color: 'text-primary' },
    { name: 'Neutral', emoji: '⚖️', color: 'text-accent' }
  ];

  return (
    <motion.div
      className="absolute inset-0 bg-bg-light"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, x: '-100%' }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center px-[5vw]">
        <motion.div
          className="bg-lavender text-primary px-8 py-3 rounded-full font-bold text-[2vw] mb-12 shadow-sm"
          initial={{ opacity: 0, y: -50 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: -50 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        >
          Detect Market Regimes <span className="text-accent">Instantly</span>
        </motion.div>

        <div className="grid grid-cols-4 gap-6 w-full max-w-[80vw]">
          {regimes.map((regime, i) => (
            <motion.div
              key={regime.name}
              className="bg-white border-2 border-accent-light rounded-3xl p-6 text-center shadow-lg shadow-accent-light/50 flex flex-col items-center justify-center gap-2"
              initial={{ opacity: 0, y: 50, scale: 0.5, rotate: -10 }}
              animate={phase >= 2 ? { opacity: 1, y: 0, scale: 1, rotate: 0 } : { opacity: 0, y: 50, scale: 0.5, rotate: -10 }}
              transition={{ delay: phase >= 2 ? i * 0.1 : 0, type: 'spring', stiffness: 300, damping: 15 }}
              whileHover={{ scale: 1.05 }}
            >
              <div className="text-[3vw]">{regime.emoji}</div>
              <div className={`font-display font-bold text-[1.5vw] ${regime.color}`}>
                {regime.name}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}