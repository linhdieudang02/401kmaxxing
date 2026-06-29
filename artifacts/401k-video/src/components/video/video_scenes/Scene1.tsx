import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 1200),
      setTimeout(() => setPhase(3), 1800),
      setTimeout(() => setPhase(4), 2800),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center text-text-inverse overflow-hidden"
      initial={{ opacity: 0, scale: 1.1 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="absolute inset-0 z-0 opacity-20">
        <video 
          src={`${import.meta.env.BASE_URL}videos/data-grid.mp4`}
          autoPlay loop muted playsInline
          className="w-full h-full object-cover"
        />
      </div>

      <motion.div className="relative z-10 text-center flex flex-col items-center">
        {/* Abstract Pink Accent Line */}
        <motion.div 
          className="h-1 bg-accent mb-8"
          initial={{ width: 0 }}
          animate={{ width: phase >= 1 ? '120px' : 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />

        <motion.h1 
          className="text-[6vw] font-black tracking-tight leading-tight"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: phase >= 2 ? 1 : 0, y: phase >= 2 ? 0 : 30 }}
          transition={{ duration: 0.8, type: "spring", bounce: 0.4 }}
        >
          Your 401k is <br />
          <span className="text-accent opacity-90 blur-[1px] absolute ml-2 mt-1">flying blind.</span>
          <span className="text-accent relative">flying blind.</span>
        </motion.h1>

        <motion.div 
          className="mt-12 flex gap-6 font-mono text-[1.5vw] opacity-70"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: phase >= 3 ? 0.7 : 0, y: phase >= 3 ? 0 : 20 }}
          transition={{ duration: 0.5 }}
        >
          <span>SPY: -1.2%</span>
          <span className="text-accent font-bold">DRIFT: 18.4%</span>
          <span>AGG: +0.4%</span>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
