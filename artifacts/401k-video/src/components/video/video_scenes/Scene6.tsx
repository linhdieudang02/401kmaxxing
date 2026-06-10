import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import logo from '@assets/401kmaxxing_logo_1778636656737.png';

export function Scene6() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 2000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 bg-[#0A0F1C] flex flex-col items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1 }}
    >
      <div className="absolute inset-0 bg-gradient-to-t from-accent/10 to-transparent" />

      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={phase >= 1 ? { scale: 1, opacity: 1 } : { scale: 0.5, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        className="mb-8 relative z-10"
      >
        <img src={logo} alt="401k-Maxxing" className="h-40 object-contain drop-shadow-2xl" />
      </motion.div>

      <motion.div
        className="text-[2.5vw] font-display font-medium text-white tracking-widest relative z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ delay: 0.5, duration: 1 }}
      >
        MASTER THE REGIME
      </motion.div>

      <motion.div
        className="absolute bottom-8 left-0 right-0 text-center px-12 z-10"
        initial={{ opacity: 0 }}
        animate={phase >= 2 ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 1 }}
      >
        <p className="text-[1vw] text-gray-500 font-mono">
          For informational purposes only. Not financial advice. Past performance does not guarantee future results.
        </p>
      </motion.div>
    </motion.div>
  );
}
