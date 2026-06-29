import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export function Scene4() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 1000),
      setTimeout(() => setPhase(3), 2000),
      setTimeout(() => setPhase(4), 3000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const etfs = [
    { name: 'SPY', w1: 40, w2: 25 },
    { name: 'QQQ', w1: 30, w2: 15 },
    { name: 'TLT', w1: 10, w2: 40 },
    { name: 'GLD', w1: 5, w2: 15 },
    { name: 'AGG', w1: 15, w2: 5 },
  ];

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: '-20vh' }}
      transition={{ duration: 0.8 }}
    >
      <div className="w-[80vw] flex justify-between items-end mb-8 relative z-10">
        <div>
          <motion.h2 
            className="text-[4vw] font-display font-black text-primary leading-tight"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: phase >= 1 ? 1 : 0, x: phase >= 1 ? 0 : -30 }}
          >
            Portfolio <br/>
            <span className="text-accent">Optimization</span>
          </motion.h2>
        </div>
        
        <motion.div 
          className="font-mono text-[1.5vw] text-right"
          initial={{ opacity: 0 }}
          animate={{ opacity: phase >= 2 ? 1 : 0 }}
        >
          <div className="text-primary/50">Targeting Max Sharpe</div>
          <div className="font-bold text-primary">Mean-Variance Framework</div>
        </motion.div>
      </div>

      <div className="w-[80vw] flex items-end h-[40vh] gap-4 border-b-2 border-primary/20 pb-4 relative z-10">
        {etfs.map((etf, i) => (
          <div key={etf.name} className="flex-1 flex flex-col justify-end items-center relative group">
            <motion.div 
              className="w-full bg-primary rounded-t-lg relative overflow-hidden"
              initial={{ height: 0 }}
              animate={{ height: phase >= 3 ? (phase >= 4 ? `${etf.w2}%` : `${etf.w1}%`) : 0 }}
              transition={{ type: 'spring', stiffness: 100, damping: 15, delay: phase === 3 ? i * 0.1 : 0 }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-accent/20 to-transparent" />
            </motion.div>
            
            <motion.div 
              className="mt-4 font-mono font-bold text-[1.5vw] text-primary"
              initial={{ opacity: 0 }}
              animate={{ opacity: phase >= 2 ? 1 : 0 }}
            >
              {etf.name}
            </motion.div>
            
            <motion.div 
              className="absolute -top-10 font-mono text-[1.2vw] font-bold text-accent"
              initial={{ opacity: 0 }}
              animate={{ opacity: phase >= 3 ? 1 : 0 }}
            >
              {phase >= 4 ? etf.w2 : etf.w1}%
            </motion.div>
          </div>
        ))}
      </div>
      
      <motion.div
        className="absolute bottom-10 bg-accent text-white px-6 py-2 rounded-full font-bold text-[1.5vw]"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: phase >= 4 ? 1 : 0, y: phase >= 4 ? 0 : 20 }}
      >
        Weights shift dynamically
      </motion.div>
    </motion.div>
  );
}
