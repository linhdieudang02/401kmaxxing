import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import logo from '@assets/401kmaxxing_logo_1778636656737.png';

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 2000),
      setTimeout(() => setPhase(3), 3500),
      setTimeout(() => setPhase(4), 7000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center bg-[#0A0F1C]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
      transition={{ duration: 1 }}
    >
      <video
        src={`${import.meta.env.BASE_URL}videos/market-data.mp4`}
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover opacity-40 mix-blend-screen"
      />
      
      <div className="relative z-10 flex flex-col items-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0, y: 50 }}
          animate={phase >= 1 ? { scale: 1, opacity: 1, y: 0 } : { scale: 0.8, opacity: 0, y: 50 }}
          transition={{ type: 'spring', stiffness: 100, damping: 20 }}
          className="mb-12"
        >
          <img src={logo} alt="401k-Maxxing" className="h-32 object-contain filter drop-shadow-[0_0_20px_rgba(16,185,129,0.3)]" />
        </motion.div>

        <div className="overflow-hidden">
          <motion.h1
            className="text-[5vw] font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-gray-400 tracking-tight leading-none"
            initial={{ y: '100%' }}
            animate={phase >= 2 ? { y: '0%' } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 150, damping: 25 }}
          >
            Regime-Aware
          </motion.h1>
        </div>
        
        <div className="overflow-hidden mt-4">
          <motion.h2
            className="text-[4vw] font-display font-medium text-accent"
            initial={{ y: '-100%' }}
            animate={phase >= 3 ? { y: '0%' } : { y: '-100%' }}
            transition={{ type: 'spring', stiffness: 150, damping: 25 }}
          >
            Portfolio Optimization
          </motion.h2>
        </div>
      </div>
    </motion.div>
  );
}
