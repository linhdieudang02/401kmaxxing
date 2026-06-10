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

  const stats = [
    { label: 'Platform AUM', value: '$420.5M', color: 'text-primary', bg: 'bg-accent-light' },
    { label: 'Pending Signals', value: '14', color: 'text-white', bg: 'bg-accent' },
    { label: 'Active Regimes', value: '3', color: 'text-white', bg: 'bg-primary' }
  ];

  return (
    <motion.div
      className="absolute inset-0 bg-bg-light"
      initial={{ opacity: 0, scale: 1.2 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, filter: 'blur(20px)' }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="absolute inset-0 flex flex-col justify-center px-[8vw]">
        <motion.h2
          className="text-[5vw] font-display font-extrabold text-primary mb-12 text-center"
          initial={{ opacity: 0, y: -50, scale: 0.8 }}
          animate={phase >= 1 ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: -50, scale: 0.8 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        >
          Multi-Client <span className="text-accent underline decoration-wavy decoration-secondary decoration-4 underline-offset-8">Dashboard</span>
        </motion.h2>

        <div className="grid grid-cols-3 gap-8">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              className={`${stat.bg} rounded-[2rem] p-10 text-center shadow-xl shadow-lavender flex flex-col justify-center relative overflow-hidden`}
              initial={{ opacity: 0, y: 100, rotate: i % 2 === 0 ? -10 : 10 }}
              animate={phase >= 2 ? { opacity: 1, y: 0, rotate: 0 } : { opacity: 0, y: 100, rotate: i % 2 === 0 ? -10 : 10 }}
              transition={{ delay: phase >= 2 ? i * 0.15 : 0, type: 'spring', stiffness: 250, damping: 18 }}
            >
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/20 rounded-full blur-2xl" />
              <div className={`text-[1.8vw] font-bold ${stat.color} opacity-80 mb-2`}>{stat.label}</div>
              <div className={`text-[4vw] font-display font-black ${stat.color} leading-none`}>{stat.value}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}