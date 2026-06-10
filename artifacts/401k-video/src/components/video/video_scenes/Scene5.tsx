import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene5() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
      setTimeout(() => setPhase(3), 7000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 bg-[#0A0F1C]"
      initial={{ opacity: 0, scale: 1.2 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, filter: 'blur(20px)' }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="absolute inset-0 flex flex-col px-[10vw] pt-[15vh]">
        <motion.h2
          className="text-[4vw] font-display font-bold text-white mb-12 text-center"
          initial={{ opacity: 0, y: -30 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: -30 }}
          transition={{ duration: 0.6 }}
        >
          Multi-Client Dashboard
        </motion.h2>

        <div className="grid grid-cols-3 gap-8">
          {[
            { label: 'Platform AUM', value: '$420.5M', color: 'text-white' },
            { label: 'Pending Signals', value: '14', color: 'text-accent' },
            { label: 'Active Regimes', value: '3', color: 'text-accent-alt' }
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              className="bg-[#1E293B] border border-gray-700 rounded-2xl p-8 text-center"
              initial={{ opacity: 0, y: 50, rotateX: -20 }}
              animate={phase >= 2 ? { opacity: 1, y: 0, rotateX: 0 } : { opacity: 0, y: 50, rotateX: -20 }}
              transition={{ delay: phase >= 2 ? i * 0.2 : 0, type: 'spring', stiffness: 100, damping: 15 }}
            >
              <div className="text-[1.5vw] text-gray-400 mb-4">{stat.label}</div>
              <div className={`text-[4vw] font-mono font-bold ${stat.color}`}>{stat.value}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
