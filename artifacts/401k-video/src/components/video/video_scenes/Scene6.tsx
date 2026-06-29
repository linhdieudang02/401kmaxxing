import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import logoSrc from "@assets/401kmaxxing_logo_1778636656737.png";

export function Scene6() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1 }}
    >
      <motion.div 
        className="relative z-10 flex flex-col items-center"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: phase >= 1 ? 1 : 0.8, opacity: phase >= 1 ? 1 : 0 }}
        transition={{ type: 'spring', bounce: 0.4 }}
      >
        <img src={logoSrc} className="w-[40vw] max-w-[500px] mb-8" />
        
        <motion.div 
          className="text-[3vw] font-display font-light text-primary tracking-widest uppercase"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: phase >= 2 ? 0 : 20, opacity: phase >= 2 ? 1 : 0 }}
          transition={{ duration: 0.8 }}
        >
          Invest like a <span className="font-bold text-accent">pro</span>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
