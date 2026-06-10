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
      className="absolute inset-0 bg-primary flex flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1 }}
    >
      <div className="absolute inset-0 bg-gradient-to-t from-accent/20 to-transparent" />

      {/* Floating stars */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute text-accent-light opacity-30 text-[2vw]"
          style={{
            left: `${10 + Math.random() * 80}%`,
            top: `${10 + Math.random() * 80}%`,
          }}
          animate={{
            scale: [1, 1.5, 1],
            rotate: [0, 90, 180],
            opacity: [0.2, 0.6, 0.2]
          }}
          transition={{ duration: 3 + Math.random() * 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          ✦
        </motion.div>
      ))}

      <motion.div
        initial={{ scale: 0, opacity: 0, rotate: -20 }}
        animate={phase >= 1 ? { scale: 1, opacity: 1, rotate: 0 } : { scale: 0, opacity: 0, rotate: -20 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className="mb-8 relative z-10 bg-white p-8 rounded-[3rem] shadow-2xl shadow-accent/50"
      >
        <img src={logo} alt="401k-Maxxing" className="h-32 object-contain" />
      </motion.div>

      <motion.div
        className="text-[3vw] font-display font-extrabold text-bg-light tracking-widest relative z-10 bg-accent px-8 py-2 rounded-full rotate-[-2deg]"
        initial={{ opacity: 0, scale: 0.5 }}
        animate={phase >= 1 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.5 }}
        transition={{ delay: 0.5, type: 'spring', stiffness: 300, damping: 20 }}
      >
        MASTER THE REGIME
      </motion.div>

      <motion.div
        className="absolute bottom-8 left-0 right-0 text-center px-12 z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ duration: 1 }}
      >
        <p className="text-[1.2vw] text-lavender/60 font-body font-medium">
          For informational purposes only. Not financial advice. Past performance does not guarantee future results.
        </p>
      </motion.div>
    </motion.div>
  );
}