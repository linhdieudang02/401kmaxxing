import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import logo from '@assets/401kmaxxing_logo_1778636656737.png';

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 1200),
      setTimeout(() => setPhase(3), 2200),
      setTimeout(() => setPhase(4), 7000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center bg-bg-light overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
      transition={{ duration: 1 }}
    >
      
      {/* Floating particles */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-8 h-8 rounded-xl bg-accent opacity-20"
          style={{
            left: `${15 + i * 15}%`,
            top: `${20 + (i % 3) * 20}%`,
            borderRadius: i % 2 === 0 ? '50%' : '25%',
          }}
          animate={{
            y: [0, -30, 0],
            rotate: [0, 90, 180],
            scale: [1, 1.2, 1]
          }}
          transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut', delay: i * 0.5 }}
        />
      ))}

      <div className="relative z-10 flex flex-col items-center">
        <motion.div
          initial={{ scale: 0, opacity: 0, rotate: -15 }}
          animate={phase >= 1 ? { scale: 1, opacity: 1, rotate: 0 } : { scale: 0, opacity: 0, rotate: -15 }}
          transition={{ type: 'spring', stiffness: 300, damping: 15 }}
          className="mb-8 bg-white p-6 rounded-3xl shadow-xl shadow-accent-light/50"
        >
          <img src={logo} alt="401k-Maxxing" className="h-24 object-contain" />
        </motion.div>

        <div className="overflow-hidden">
          <motion.h1
            className="text-[6vw] font-display font-extrabold text-primary tracking-tight leading-none text-center"
            initial={{ y: '100%', rotate: 5 }}
            animate={phase >= 2 ? { y: '0%', rotate: 0 } : { y: '100%', rotate: 5 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          >
            Regime-Aware
          </motion.h1>
        </div>
        
        <div className="overflow-hidden mt-4 bg-accent text-white px-8 py-3 rounded-full shadow-lg shadow-accent/30">
          <motion.h2
            className="text-[3vw] font-display font-bold"
            initial={{ y: '-150%', scale: 0.8 }}
            animate={phase >= 3 ? { y: '0%', scale: 1 } : { y: '-150%', scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 250, damping: 20 }}
          >
            Portfolio Optimization
          </motion.h2>
        </div>
      </div>
    </motion.div>
  );
}